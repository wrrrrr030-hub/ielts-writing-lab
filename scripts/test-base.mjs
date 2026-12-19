// All destructive browser fixtures remain loopback-only, even when TEST_URL is overridden.
const url=new URL(process.env.TEST_URL||'http://127.0.0.1:8765/');
if(url.protocol!=='http:'||!['127.0.0.1','localhost'].includes(url.hostname)||url.username||url.password||url.search||url.hash)throw Error('Browser tests require an isolated loopback HTTP origin');
export const TEST_BASE=url.href.endsWith('/')?url.href:url.href+'/';
