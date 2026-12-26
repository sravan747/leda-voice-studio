MIRROR FACE - preview (no voice yet)
1. Delete old  src\M2  and  public\m2  if they exist.
2. Copy  src\M2 -> C:\Videoeditor\src\M2   and   public\m2 -> C:\Videoeditor\public\m2
3. Root.tsx:  import {M2Composition} from './M2';   and inside <RemotionRoot>:  <M2Composition />
4. Preview: npx remotion studio -> MirrorFace
5. Render: npx remotion render MirrorFace out\mirror-face.mp4 --scale=2 --concurrency=4
