# Empaqueta los GeoTIFF de 20 m en un archivo comprimido para la página.
import rasterio, glob, numpy as np, json, gzip, os, sys
src, dst = sys.argv[1], sys.argv[2]
fs = sorted(glob.glob(os.path.join(src, '*.tif')))
arrs, ids = [], []
for f in fs:
    with rasterio.open(f) as s:
        a = s.read(1); nd = s.nodata; T = s.transform; W, H = s.width, s.height
    arrs.append(a); ids.append(os.path.basename(f)[:3])
mask = np.all(np.stack([a != 255 for a in arrs]), axis=0)
idx = np.flatnonzero(mask.ravel())
partes = [np.packbits(mask.ravel()).tobytes()] + [a.ravel()[idx].astype(np.uint8).tobytes() for a in arrs]
raw = b''.join(partes)
open(os.path.join(dst, 'capas.bin.gz'), 'wb').write(gzip.compress(raw, 9))
meta = {"west": T.c, "north": T.f, "dx": T.a, "dy": -T.e, "nx": W, "ny": H, "validas": int(len(idx)), "capas": ids, "celda_m": 20}
json.dump(meta, open(os.path.join(dst, 'capas.json'), 'w'))
print(meta, len(raw), os.path.getsize(os.path.join(dst, 'capas.bin.gz')))
