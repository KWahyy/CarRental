// Public ownership proof. IndexNow requires this value in a publicly readable file.
export const key = 'b6a8731f09abbc4931d0d64a35d3bd8a';
export const origin = 'https://www.prestigeluxor.com';
export const keyLocation = origin + '/' + key + '.txt';

export function changes(previous, current) {
  return Object.keys(current).filter(path =>
    /^\/(locations\/[a-z0-9-]+|ferrari-la|lamborghini-la|san-diego-sports-cars|cars\/[a-z0-9][a-z0-9-]*|blog\/[a-zA-Z0-9][a-zA-Z0-9_-]*)$/.test(path)
    && previous[path] !== current[path]);
}

export async function notify(paths, request = fetch) {
  if (!paths.length) return 0;
  const urlList = paths.map(path => origin + path);
  const result = await request('https://api.indexnow.org/indexnow', {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(4500),
    headers:{'content-type':'application/json; charset=utf-8'},
    body: JSON.stringify({host:new URL(origin).hostname,key,keyLocation,urlList})
  });
  if (![200,202].includes(result.status)) throw new Error('IndexNow HTTP '+result.status);
  return result.status;
}
