import {mountEditor, getEdits, showMatches} from './editor.js?v=1.1.1';

const api = globalThis.SillyTavern;
const ctx = api?.getContext?.();
const events = ctx?.eventTypes ?? ctx?.event_types;
const version = '1.1.1';
const title = '龙族夜话';
const book = title + '·按需资料 ' + version;
const marker = 'cassell-zh-v1';
const owners = globalThis[Symbol.for('sillytavern.night.lore-owners.v1')] ??= new WeakMap();
const pending = new Map();
let worker, sequence = 0, notified = false, failed = false;

function matches(c) {
    if (c?.characterId == null || ![undefined, null, '', false].includes(c.groupId)) return false;
    const card = c.characters?.[c.characterId]?.data;
    const ext = card?.extensions;
    return ext?.dragon_raja_night === marker && !ext.teyvat_night && !ext.hogwarts_night &&
        !card.character_book?.entries?.length;
}

function requestOwner(payload, c, selected) {
    const card = c.characters?.[c.characterId];
    let owner = owners.get(payload);
    if (!owner) {
        const ext = card?.data?.extensions;
        const thread = selected || ext?.teyvat_night || ext?.hogwarts_night ? c.chat : null;
        owner = {id:c.characterId, chat:c.chatId, group:c.groupId, avatar:card?.avatar, thread};
        owners.set(payload, owner);
    }
    if (owner.id !== c.characterId || owner.chat !== c.chatId || owner.group !== c.groupId ||
        owner.avatar !== card?.avatar) return null;
    // Earlier plugins do not know this card's tag. Adopt a missing reference
    // only after validating all four identifiers. Never replace another thread.
    if (selected && owner.thread === null) owner.thread = c.chat;
    return owner.thread === c.chat ? owner : null;
}

function reset() {
    worker?.terminate();
    worker = undefined;
    for (const p of pending.values()) {
        clearTimeout(p.timer);
        p.resolve(null);
    }
    pending.clear();
    if (notified || failed) showMatches([], '');
    notified = failed = false;
}
function unavailable(message) {
    reset();
    failed = true;
    showMatches([], message);
    console.warn('[' + title + '] ' + message);
    globalThis.toastr?.warning?.(message, title);
}

function query(messages, meta) {
    if (!worker) {
        const active = new Worker(new URL('./worker.js?v=1.1.1', import.meta.url), {
            type:'module', name:'DragonRajaNight',
        });
        worker = active;
        const fail = () => {
            if (active === worker) unavailable('随行世界书读取失败。请检查扩展是否完整，更新后刷新页面。');
        };
        active.onerror = active.onmessageerror = fail;
        active.onmessage = ({data}) => {
            if (active !== worker) return;
            const p = pending.get(data.id);
            if (!p) return;
            if (!Array.isArray(data.entries)) return fail();
            pending.delete(data.id);
            clearTimeout(p.timer);
            p.resolve(data.entries);
        };
    }
    const id = ++sequence;
    return new Promise(resolve => {
        const timer = setTimeout(() => unavailable('读取随行世界书超时，请重新生成。'), 10000);
        pending.set(id, {timer, resolve});
        worker.postMessage({id, messages, meta:{...meta, edits:getEdits()}});
    });
}

function snapshot(c) {
    const messages = [], roles = [];
    let persona = c.name1 || '';
    const chat = c.chat || [];
    for (let i = chat.length - 1; i >= 0 && messages.length < 8; --i) {
        const m = chat[i];
        if (!m || m.is_system || typeof m.mes !== 'string' || !m.mes.trim()) continue;
        if (!persona && m.is_user) persona = m.name;
        const text = m.mes;
        messages.push(messages.length >= 4 && text.length > 2200 ? text.slice(0,650)+'…'+text.slice(-1550) : text);
        roles.push(m.is_user === false ? 'a' : 'u');
    }
    return {messages:messages.reverse(), meta:{mask:roles.reverse().join(''), persona:String(persona || '').slice(0,48)}};
}
async function onLore(payload) {
    if (!Array.isArray(payload?.characterLore)) return;
    const c = api.getContext();
    const selected = matches(c);
    const owner = requestOwner(payload, c, selected);
    if (!selected) {
        if (worker || notified || failed) reset();
        return;
    }
    const duplicate = () => payload.characterLore.some(row => row.world === book);
    if (!owner || duplicate()) return;
    const {messages, meta} = snapshot(c);
    try {
        const rows = await query(messages, meta);
        const now = api.getContext();
        if (!rows || !matches(now) || requestOwner(payload, now, true) !== owner || duplicate()) return;
        const current = snapshot(now);
        if (current.meta.mask !== meta.mask || current.meta.persona !== meta.persona ||
            current.messages.length !== messages.length || current.messages.some((s,i) => s !== messages[i])) return;
        for (const row of rows) {
            payload.characterLore.push({
                uid:row.uid, world:book, comment:row.comment, content:row.content, order:row.order,
                position:1, constant:true, key:[], keysecondary:[], selective:false,
                excludeRecursion:true, preventRecursion:true, delayUntilRecursion:false,
                probability:100, useProbability:false, disable:false, ignoreBudget:false,
                group:'', scanDepth:1, matchWholeWords:false, displayIndex:row.uid,
            });
        }
        const status = rows.length ? '已匹配 ' + rows.length + ' 条，实际写入量受酒馆的世界书预算限制。'
            : '已识别配套卡。本轮没有匹配到人物、地点或设定。';
        showMatches(rows, status);
        if (!notified) {
            const message = '随行世界书 ' + version + ' 已就绪。' + status;
            console.info('[' + title + '] ' + message);
            globalThis.toastr?.info?.(message, title);
            notified = true;
        }
        failed = false;
    } catch {
        unavailable('未能加载龙族资料，请刷新酒馆后重试。');
    }
}
mountEditor(api, version);
if (ctx?.eventSource && events?.WORLDINFO_ENTRIES_LOADED) {
    ctx.eventSource.on(events.WORLDINFO_ENTRIES_LOADED, onLore);
    if (events.CHAT_CHANGED) ctx.eventSource.on(events.CHAT_CHANGED, reset);
} else {
    unavailable('当前酒馆缺少世界书加载事件，请更新酒馆。');
}
