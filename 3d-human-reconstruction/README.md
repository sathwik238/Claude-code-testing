# 3D human reconstruction from front/back photos

## Honest state of the technology

Two flat photos do not contain measured depth. Any pipeline that turns them
into a 3D mesh is **reconstructing a plausible body**, not scanning one.
That's fine for viewing/rotating an avatar; it is not fine for anything
requiring measurement accuracy (medical, forensic, tailoring to the mm).

Two genuinely different approaches exist, and they use your back photo very
differently:

### Option A — Single-photo neural reconstruction (ECON, PIFuHD)
These models take **one** photo and predict both front and back surface
geometry themselves — the back is hallucinated by the network, not measured
from your back photo, even if you have one. This is the easiest path to a
good-looking static mesh.

Verified from the [ECON](https://github.com/YuliangXiu/ECON) repo:
```bash
git clone https://github.com/YuliangXiu/ECON.git
cd ECON
# follow their install docs (Ubuntu/Windows/Docker instructions in the repo)
bash fetch_data.sh   # downloads SMPL-X + pretrained weights

# put your front photo in ./examples, then:
python -m apps.infer -cfg ./configs/econ.yaml -in_dir ./examples -out_dir ./results
```
Requires an NVIDIA GPU (the repo doesn't publish a hard VRAM minimum in its
README — 8GB+ is a safe target for these implicit-function models). Output
is a textured mesh you can drop straight into `viewer.html` in this folder.

PIFuHD is the older, comparable alternative — same single-photo caveat.

### Option B — Dual-photo silhouette fitting (uses both real photos)
If you actually want the back photo's information used, the standard
technique is: segment the person in both photos to get two silhouettes,
then fit a parametric body model (SMPL-X) so its projected silhouette
matches *both* views simultaneously. This is what commercial body-scanning
apps do.

There isn't one polished, ready-to-run open-source repo that does exactly
this two-view fit out of the box. The realistic path is to take
[SMPLify-X](https://github.com/vchoutas/smplify-x) — the standard SMPL-X
fitting toolkit, which natively fits to *one* image's 2D keypoints/silhouette
— and add a second reprojection/silhouette loss term for the back view. This
is a legitimate, known technique, but it's a real local project (SMPL-X
model license + registration, a differentiable renderer such as PyTorch3D,
and writing the second-view loss term yourself), not a one-command tool. I'm
not shipping a from-scratch optimizer here since it can't be verified
without SMPL-X's licensed model files and a GPU to actually run it against.

### Not recommended for 2 photos
Photogrammetry apps (Polycam, Luma AI, etc.) expect 10-50+ photos from many
angles. Feeding them just front+back produces an incomplete, low-quality
mesh — they're the wrong tool for this input.

## What's in this folder

`viewer.html` — a self-contained, dependency-free 3D mesh viewer. Open it in
any browser (no build step, no server needed) and drag in the `.obj`,
`.glb`/`.gltf`, or `.ply` file that Option A or B produces. Orbit, pan, and
zoom with the mouse. Nothing is uploaded — it all renders locally in-browser
via Three.js loaded from a CDN.

## Recommended path if you're just exploring

1. Run ECON (Option A) on your front photo, on a machine with an NVIDIA GPU.
2. Open `viewer.html` and drop in the resulting mesh to rotate/inspect it.
3. Only invest in Option B if getting the *back* geometry right (not
   guessed) actually matters for your use case.
