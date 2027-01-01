import {makeIndex} from './engine.js?v=1.1.2';

let index;
async function load() {
    const res = await fetch(new URL('./catalog.json?v=1.1.2', import.meta.url), {
        mode:'same-origin', credentials:'same-origin',
    });
    if (!res.ok) throw new Error('找不到本地资料');
    return makeIndex(await res.json());
}

self.onmessage = async ({data:{id, messages, meta}}) => {
    try {
        const select = await (index ??= load());
        self.postMessage({id, entries:select(messages, meta)});
    } catch {
        self.postMessage({id, error:true});
    }
};
