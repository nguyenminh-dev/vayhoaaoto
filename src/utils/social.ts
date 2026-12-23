export function socialUrl(value: unknown, domain: string): string | undefined {
  if(typeof value!=='string'||!value) return undefined;
  try {
    const url=new URL(value);
    if(url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&(url.hostname===domain||url.hostname.endsWith('.'+domain))) return value;
  } catch { return undefined; }
}
