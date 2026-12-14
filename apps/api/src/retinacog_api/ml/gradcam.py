"""Thread-safe class-specific Grad-CAM on features[-1] for the frozen EfficientNet-B0."""

from __future__ import annotations

from typing import Any

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from matplotlib import colormaps
from PIL import Image

from ..core.constants import GRADCAM_OVERLAY_ALPHA, GRADCAM_TARGET_LAYER


class GradCAMError(RuntimeError):
    """Raised when Grad-CAM target resolution or gradient computation fails."""


def describe_layer(layer: Any) -> dict[str, Any]:
    """Verify whether a target layer is convolutional (matches Phase 05)."""
    facts: dict[str, Any] = {
        "type": type(layer).__name__,
        "is_conv2d": isinstance(layer, nn.Conv2d),
        "is_module": isinstance(layer, nn.Module),
    }
    weight = getattr(layer, "weight", None)
    facts["has_weight"] = weight is not None
    facts["weight_shape"] = list(weight.shape) if weight is not None else None
    facts["weight_ndim"] = int(weight.ndim) if weight is not None else None
    conv_children = (
        [(name, child) for name, child in layer.named_modules() if isinstance(child, nn.Conv2d)]
        if isinstance(layer, nn.Module)
        else []
    )
    facts["n_conv_children"] = len(conv_children)
    facts["direct_conv"] = bool(
        facts["is_conv2d"] or (facts["has_weight"] and facts["weight_ndim"] == 4)
    )
    facts["convolutional"] = bool(facts["direct_conv"] or conv_children)
    return facts


def resolve_target_layer(model: nn.Module) -> tuple[nn.Module, str]:
    features = getattr(model, "features", None)
    if features is None:
        raise GradCAMError("Model has no .features attribute for Grad-CAM")
    layer = features[-1]
    facts = describe_layer(layer)
    if not facts["convolutional"]:
        raise GradCAMError(f"Target layer {GRADCAM_TARGET_LAYER} is not convolutional")
    return layer, GRADCAM_TARGET_LAYER


def safe_normalize(array: np.ndarray, rtol: float = 1e-12) -> tuple[np.ndarray, bool]:
    """Min-max normalize to [0, 1]; all-zero or numerically flat maps return zeros cleanly."""
    values = np.asarray(array, dtype=np.float64)
    if values.size == 0:
        return values.copy(), True
    low = float(np.min(values))
    high = float(np.max(values))
    if not np.isfinite(low) or not np.isfinite(high):
        return np.zeros_like(values, dtype=np.float64), True
    spread = high - low
    tolerance = max(abs(high) * rtol, 1e-30)
    if spread <= tolerance:
        return np.zeros_like(values, dtype=np.float64), True
    return (values - low) / spread, False


def heatmap_rgb(cam: np.ndarray) -> np.ndarray:
    """Map [0, 1] CAM array to RGB uint8 using the jet colormap."""
    values = np.clip(np.asarray(cam, dtype=np.float64), 0.0, 1.0)
    rgba = colormaps["jet"](values)
    return (rgba[:, :, :3] * 255).astype(np.uint8)


def overlay_rgb(
    image: Image.Image,
    cam: np.ndarray,
    alpha: float = GRADCAM_OVERLAY_ALPHA,
) -> np.ndarray:
    """Blend heatmap over display image without mutating the source image."""
    base = np.asarray(image.convert("RGB"), dtype=np.float64)
    if base.shape[:2] != cam.shape:
        cam = np.asarray(
            Image.fromarray(np.asarray(cam, dtype=np.float32)).resize(
                (base.shape[1], base.shape[0]),
                Image.Resampling.BILINEAR,
            ),
            dtype=np.float64,
        )
    colour = heatmap_rgb(cam).astype(np.float64)
    blended = (1.0 - alpha) * base + alpha * colour
    return np.clip(blended, 0, 255).astype(np.uint8)


class GradCAM:
    """Scoped Grad-CAM helper that registers hooks cleanly and always removes them on close()."""

    def __init__(
        self,
        model: nn.Module,
        target_layer: nn.Module | None = None,
        device: torch.device | None = None,
        layer_name: str | None = None,
    ) -> None:
        self.model = model
        if target_layer is None:
            target_layer, layer_name = resolve_target_layer(model)
        self.layer_name = layer_name or type(target_layer).__name__
        facts = describe_layer(target_layer)
        if not facts["convolutional"]:
            raise GradCAMError("Refusing non-convolutional Grad-CAM target layer")
        self.layer = target_layer
        self.layer_facts = facts
        self.device = device if device is not None else next(model.parameters()).device
        self._activations: torch.Tensor | None = None
        self._gradients: torch.Tensor | None = None
        self._handles: list[Any] = []
        self._closed = False
        self._handles.append(target_layer.register_forward_hook(self._capture_activations))

    def _capture_activations(self, _module: nn.Module, _inputs: Any, output: torch.Tensor) -> None:
        self._activations = output.detach()
        if output.requires_grad:
            self._handles.append(output.register_hook(self._capture_gradients))

    def _capture_gradients(self, grad: torch.Tensor) -> None:
        self._gradients = grad.detach()

    def generate(
        self,
        input_tensor: torch.Tensor,
        *,
        target_class: int | None = None,
        image_size: tuple[int, int] | None = None,
    ) -> dict[str, Any]:
        """Compute Grad-CAM using raw target-class logit with gradients enabled on input only."""
        if self._closed:
            raise GradCAMError("GradCAM instance is already closed")
        if input_tensor.ndim == 3:
            input_tensor = input_tensor.unsqueeze(0)
        if input_tensor.shape[0] != 1:
            raise GradCAMError(f"Grad-CAM expects batch size 1, got {input_tensor.shape[0]}")

        tensor = (
            input_tensor.to(self.device, dtype=torch.float32)
            .detach()
            .clone()
            .requires_grad_(True)
        )
        self._activations = None
        self._gradients = None
        self.model.eval()
        self.model.zero_grad(set_to_none=True)

        with torch.enable_grad():
            logits = self.model(tensor)
            if logits.ndim != 2:
                raise GradCAMError(f"Unexpected logits shape {tuple(logits.shape)}")
            n_classes = int(logits.shape[1])
            chosen_class = (
                int(torch.argmax(logits, dim=1)[0])
                if target_class is None
                else int(target_class)
            )
            if not 0 <= chosen_class < n_classes:
                raise GradCAMError(f"target_class {chosen_class} outside 0..{n_classes - 1}")
            score = logits[0, chosen_class]
            score.backward()

        if self._activations is None or self._gradients is None:
            raise GradCAMError("Hooks did not capture activations and gradients")

        activations = self._activations
        gradients = self._gradients
        if activations.ndim != 4 or gradients.ndim != 4:
            raise GradCAMError("Expected 4D activation and gradient maps")

        weights = gradients.mean(dim=(2, 3), keepdim=True)
        weighted = (weights * activations).sum(dim=1, keepdim=True)
        cam = torch.relu(weighted)[0, 0]

        height, width = image_size if image_size is not None else tuple(tensor.shape[-2:])
        cam_resized = F.interpolate(
            cam[None, None],
            size=(int(height), int(width)),
            mode="bilinear",
            align_corners=False,
        )[0, 0]
        cam_np = cam_resized.detach().cpu().numpy().astype(np.float64)
        normalized, degenerate = safe_normalize(cam_np)

        # Clear any stale gradients without modifying parameters
        self.model.zero_grad(set_to_none=True)
        self._activations = None
        self._gradients = None

        return {
            "cam": normalized,
            "target_class": chosen_class,
            "layer_name": self.layer_name,
            "degenerate_zero_map": bool(degenerate),
            "logits": logits.detach().cpu().numpy()[0].tolist(),
        }

    def close(self) -> dict[str, Any]:
        removed = 0
        for handle in list(self._handles):
            try:
                handle.remove()
                removed += 1
            except Exception:
                pass
        self._handles.clear()
        self._activations = None
        self._gradients = None
        self._closed = True
        return {"hooks_removed": removed, "closed": True}

    def __enter__(self) -> GradCAM:
        return self

    def __exit__(self, *_exc_info: Any) -> bool:
        self.close()
        return False
