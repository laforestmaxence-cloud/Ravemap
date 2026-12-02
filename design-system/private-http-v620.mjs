// The integration fixture supplies both the test token and the media through stdin.
const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const {method, path, token, content, type} = JSON.parse(Buffer.concat(chunks).toString());
const headers = {Authorization: 'Bearer ' + token};
if (type) headers['Content-Type'] = type;
const response = await fetch('http://127.0.0.1:5000' + path, {
  method, headers, body: content === null ? undefined : Buffer.from(content, 'base64'),
  redirect: 'error', signal: AbortSignal.timeout(10000),
});
const bytes = Buffer.from(await response.arrayBuffer());
console.log(JSON.stringify({status: response.status, body: bytes.toString('base64')}));
