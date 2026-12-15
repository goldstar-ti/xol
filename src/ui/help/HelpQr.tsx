// A QR code for the phone link, drawn as one SVG path on a paper square so a camera reads it in every colour mode. The generator loads only when asked for.
import { useEffect, useState } from 'react';

const QUIET = 4;

export function HelpQr({ link }: { link: string }) {
  const [d, setD] = useState<{ path: string; n: number }>();
  useEffect(() => {
    let live = true;
    void import('qrcode-generator').then(({ default: qr }) => {
      const q = qr(0, 'M'); q.addData(link); q.make();
      const n = q.getModuleCount();
      let path = '';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) path += `M${x + QUIET} ${y + QUIET}h1v1h-1z`;
      if (live) setD({ path, n });
    });
    return () => { live = false; };
  }, [link]);
  return <div className="xo-qr">
    {d ? <svg className="xo-qr-code" viewBox={`0 0 ${d.n + QUIET * 2} ${d.n + QUIET * 2}`} shapeRendering="crispEdges" role="img" aria-label="QR code for the phone link"><path d={d.path} /></svg> : <p>Drawing the code.</p>}
    <a href={link} target="_blank" rel="noreferrer">{link}</a>
    <p>Scan it with the phone's camera. It opens the setting; it changes nothing.</p>
  </div>;
}
