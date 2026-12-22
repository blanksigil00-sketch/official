export function radarSvg(stats, size = 200) {
  const keys = ["atk","def","mag","tec","spd","luk"];
  const labels = ["攻撃","防御","魔力","技","速","運"];
  const vals = keys.map(k => Math.max(0, stats[k] || 0));
  const mv = Math.max(...vals,1); const max = [180,300,500,800,1200].find(v=>mv*1.1<=v) || Math.ceil((mv*1.15)/100)*100;
  const c = 110, r = 66;
  const pt = (i, f) => { const a = -Math.PI/2 + i*Math.PI/3; return [c + Math.cos(a)*r*f, c + Math.sin(a)*r*f]; };
  const poly = f => keys.map((_,i)=>pt(i,f).map(n=>n.toFixed(1)).join(",")).join(" ");
  const dataPoly = keys.map((_,i)=>pt(i, Math.min(1, vals[i]/max)).map(n=>n.toFixed(1)).join(",")).join(" ");
  const texts = keys.map((_,i)=>{ const [x,y]=pt(i,1.22); return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="12" fill="currentColor">${labels[i]} ${vals[i]}</text>`; }).join("");
  return `<svg viewBox="0 0 220 220" width="${size}" height="${size}" role="img" aria-label="能力チャート">${[0.25,0.5,0.75,1].map(f=>`<polygon points="${poly(f)}" fill="none" stroke="rgba(255,255,255,.18)"/>`).join("")}<polygon points="${dataPoly}" fill="rgba(212,175,55,.35)" stroke="#d4af37" stroke-width="2"/>${texts}</svg><div class="muted" style="font-size:10px;">目安上限: ${max}</div>`;
}
