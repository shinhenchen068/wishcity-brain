# station.js 裡 HATCHES、CANOPY 的數字是這支算出來的（第 19 班，班外算的；頁面不會載入這個檔）。
# 用法：python3 hinges.py <原始的 20_星艦_曉光號_v3可開.glb> <輸出.json>   （要 numpy；讀的是 Drive 上的原檔，不是匯入後壓過的 model.glb）
# 做法：原檔的「關_…」「開_…」兩組零件頂點順序一樣。九片蓋板在同一個網格裡：先照相連的頂點分島，
#       每個島拿「關」「開」的頂點做剛體對位（Kabsch），轉法一樣的島併成一片；再從旋轉矩陣取轉軸、軸上一點、角度。
# 從原檔的「關」「開」兩組零件算每一片蓋板的鉸鏈（軸上的點、方向、角度）
import json, struct, sys, numpy as np
raw = sys.argv[1]
b = open(raw, 'rb').read()
jl = struct.unpack('<I', b[12:16])[0]
J = json.loads(b[20:20+jl])
bo = 20 + jl + 8
BIN = b[bo:]
CT = {5120: 'b', 5121: 'B', 5122: 'h', 5123: 'H', 5125: 'I', 5126: 'f'}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]
    n = NC[a['type']]; dt = np.dtype('<' + CT[a['componentType']])
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = bv.get('byteStride', 0)
    if stride and stride != dt.itemsize * n:
        out = np.zeros((a['count'], n), dt)
        for k in range(a['count']):
            out[k] = np.frombuffer(BIN, dt, n, off + k * stride)
        return out
    return np.frombuffer(BIN, dt, a['count'] * n, off).reshape(a['count'], n)
def node_mat(n):
    M = np.eye(4)
    if 'matrix' in n: return np.array(n['matrix']).reshape(4, 4).T
    t = n.get('translation', [0, 0, 0]); s = n.get('scale', [1, 1, 1]); q = n.get('rotation', [0, 0, 0, 1])
    x, y, z, w = q
    R = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
    M[:3, :3] = R * np.array(s); M[:3, 3] = t
    return M
parent = {}
for i, n in enumerate(J['nodes']):
    for c in n.get('children', []): parent[c] = i
def world(i):
    M = node_mat(J['nodes'][i])
    while i in parent:
        i = parent[i]; M = node_mat(J['nodes'][i]) @ M
    return M
def prims(name):
    for i, n in enumerate(J['nodes']):
        if n.get('name') == name:
            M = world(i); out = []
            for p in J['meshes'][n['mesh']]['primitives']:
                P = acc(p['attributes']['POSITION']).astype(np.float64)
                P = (M[:3, :3] @ P.T).T + M[:3, 3]
                I = acc(p['indices']).reshape(-1).astype(np.int64)
                out.append((J['materials'][p['material']]['name'], P, I))
            return out
    raise SystemExit('no node ' + name)
def islands(P, I):
    key = {}; rep = np.zeros(len(P), int)
    for k, p in enumerate(np.round(P, 4)):
        rep[k] = key.setdefault(tuple(p), k)
    par = list(range(len(P)))
    def f(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for t in I.reshape(-1, 3):
        a, b2, c = (f(rep[x]) for x in t)
        par[b2] = a; par[c] = a
    root = np.array([f(rep[k]) for k in range(len(P))])
    used = np.zeros(len(P), bool); used[I] = True
    return root, used
def kabsch(A, B):
    ca, cb = A.mean(0), B.mean(0)
    H = (A - ca).T @ (B - cb)
    U, S, Vt = np.linalg.svd(H)
    d = np.sign(np.linalg.det(Vt.T @ U.T))
    R = Vt.T @ np.diag([1, 1, d]) @ U.T
    t = cb - R @ ca
    return R, t
def axis_of(R, t):
    ang = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1))
    ax = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    ax = ax / np.linalg.norm(ax)
    # 軸上的一點：解 (I - R) p = t（最小平方，沿軸方向不定）
    p = np.linalg.lstsq(np.eye(3) - R, t, rcond=None)[0]
    p = p - ax * (p @ ax)   # 取離原點最近的那一點
    return ax, p, ang
res = {}
for label, cn, on in (('hatch', '關_艙蓋艙門', '開_艙蓋艙門'), ('canopyFrame', '關_艙罩框', '開_艙罩框'), ('canopyGlass', '關_艙罩玻璃', '開_艙罩玻璃')):
    C = prims(cn); O = prims(on)
    print(label, [(m, len(P), len(I) // 3) for m, P, I in C], [(m, len(P), len(I) // 3) for m, P, I in O])
    if label != 'hatch':
        A = np.vstack([P for m, P, I in C]); B = np.vstack([P for m, P, I in O])
        R, t = kabsch(A, B); ax, p, ang = axis_of(R, t)
        err = np.abs((R @ A.T).T + t - B).max()
        print('  axis', np.round(ax, 4), 'point', np.round(p, 3), 'deg', round(np.degrees(ang), 2), 'maxerr', err)
        print('  closed bbox', np.round(A.min(0), 2), np.round(A.max(0), 2), ' open bbox', np.round(B.min(0), 2), np.round(B.max(0), 2))
        res[label] = dict(axis=ax.round(5).tolist(), point=p.round(4).tolist(), deg=round(float(np.degrees(ang)), 3), open=[B.min(0).round(3).tolist(), B.max(0).round(3).tolist()], closed=[A.min(0).round(3).tolist(), A.max(0).round(3).tolist()])
        continue
    groups = []
    for (m, P, I), (m2, P2, I2) in zip(C, O):
        assert m == m2 and len(P) == len(P2); print('  same index order:', bool((I == I2).all()))
        root, used = islands(P, I)
        for r in np.unique(root[used]):
            sel = (root == r) & used
            A, B = P[sel], P2[sel]
            R, t = kabsch(A, B); ax, p, ang = axis_of(R, t)
            err = np.abs((R @ A.T).T + t - B).max()
            groups.append(dict(mat=m, n=int(sel.sum()), c=A.mean(0), lo=A.min(0), hi=A.max(0), olo=B.min(0), ohi=B.max(0), ax=ax, p=p, ang=ang, err=err, R=R, t=t))
    print('  islands', len(groups), 'max island err', max(g['err'] for g in groups))
    # 同一片蓋板：轉法一樣的島
    hatches = []
    for g in groups:
        for h in hatches:
            if np.abs(h['R'] - g['R']).max() < 1e-3 and np.abs(h['t'] - g['t']).max() < 1e-2:
                h['parts'].append(g); break
        else:
            hatches.append(dict(R=g['R'], t=g['t'], parts=[g]))
    out = []
    for h in sorted(hatches, key=lambda h: (min(p['lo'][0] for p in h['parts']))):
        lo = np.min([p['lo'] for p in h['parts']], 0); hi = np.max([p['hi'] for p in h['parts']], 0)
        olo = np.min([p['olo'] for p in h['parts']], 0); ohi = np.max([p['ohi'] for p in h['parts']], 0)
        ax, p, ang = axis_of(h['R'], h['t'])
        out.append(dict(parts=len(h['parts']), verts=sum(q['n'] for q in h['parts']), closed=[lo.round(3).tolist(), hi.round(3).tolist()], open=[olo.round(3).tolist(), ohi.round(3).tolist()], axis=ax.round(5).tolist(), point=p.round(4).tolist(), deg=round(float(np.degrees(ang)), 3)))
        print('  hatch parts', len(h['parts']), 'closed', lo.round(2), hi.round(2), 'open', olo.round(2), ohi.round(2), 'axis', ax.round(3), 'pt', p.round(2), 'deg', round(np.degrees(ang), 1))
    res['hatches'] = out
# 船殼底：幾個 x 位置、中線附近最低的 y
for m, P, I in prims('船身_船殼'):
    if m != '奶油白船殼': continue
    for x in (4, 8, 12, 16, 20, 24, 27):
        s = (np.abs(P[:, 0] - x) < 0.6) & (np.abs(P[:, 2]) < 0.5)
        print('  hull x', x, 'min y', P[s, 1].min().round(3) if s.any() else None, 'max y', P[s, 1].max().round(3) if s.any() else None)
    print('  hull bbox', P.min(0).round(2), P.max(0).round(2))
json.dump(res, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
