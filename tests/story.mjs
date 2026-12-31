// Run from this repository with Node 22+ using node tests/story.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeIndex} from '../engine.js';

const db=JSON.parse(readFileSync(new URL('../catalog.json',import.meta.url),'utf8'));
const select=makeIndex(db);
const chapters=db.events.filter(r=>!r.scene);
assert.equal(chapters.length,122);
assert.equal(new Set(db.events.map(r=>r.n)).size,db.events.length);
let count=0;
function check(prompt,expected,persona='') {
    const messages=[prompt].flat();
    const mask=messages.map((_,i)=>(messages.length-i)%2 ? 'u' : 'a').join('');
    const rows=select(messages,{mask,persona});
    const refs=rows.filter(r=>r.uid>=5000);
    assert(rows.length<=11 && refs.length<=1);
    const got=refs[0]?.comment || '';
    assert(expected ? got.includes(expected) : !got,JSON.stringify({prompt,expected,got}));
    count++;
    return rows;
}
for (const e of db.events) {
    for (const rule of e.rules) check(rule.map(group=>group.split('|')[0]).join('，'),e.n);
    if (e.scene) continue;
    const entry=check('请给我《'+e.volume+'》'+e.section+'的提纲',e.n);
    assert(entry[0].content.includes(e.d));
    check(e.d,e.n);
}
const intro='初见诺诺 · 火之晨曦 · 第一幕 卡塞尔之门';
for (const prompt of ['第一次见诺诺','初遇陈墨瞳','我和诺诺初次见面','路明非和陈墨瞳第一次见面',
    '路明非第一次遇到诺诺','首次遇见红发巫女','第一次见到诺诺','头一回见诺诺',
    '路明非走错女洗手间','从第一次见到诺诺的地方开始','初见诺诺，不要出现电影院解围',
    ['想从哪里开始？','第一次见诺诺'],['想写诺诺。','从哪段开始？','我第一次见她'],
    ['第一次见诺诺','她抬起眉毛。','继续']]) {
    const rows=check(prompt,intro);
    assert.equal(rows.length,4,JSON.stringify(rows.map(r=>r.comment)));
    const text=rows.map(r=>r.content).join('\n');
    for (const term of ['【陈墨瞳】','【路明非】','【丽晶酒店','四叶草','女洗手间','古德里安']) assert(text.includes(term));
    assert(!/电影院|影院|师姐|告白|赵孟华|入学决定|S级/u.test(text));
}
for (const cue of ['诺诺','陈墨瞳','路明非','卡塞尔学院','芝加哥火车站','路明非和诺诺是朋友','不是第一次见诺诺',
    '今天又见到了诺诺','我跟诺诺是青梅竹马','我和诺诺从小就认识，今天第一次见诺诺的父亲','第一次见诺诺的父亲','初见诺诺的照片',
    '我扮演自创角色第一次见诺诺','我是原创角色，第一次见诺诺','我不是路明非，第一次见诺诺',
    '我在东京塔第一次见诺诺','初见诺诺，地点是图书馆','架空剧情，初遇诺诺','楚子航第一次见诺诺',
    ['我叫阿明，是原创新生。','你想从哪里开始？','初见诺诺'],['第一次见诺诺','女孩看了看你','转场，东京塔上有谁'],
    ['第一次见诺诺','她已经离开了。','继续']]) check(cue,'');
check('第一次见诺诺',intro,'路明非');
check('第一次见诺诺','','楚子航');
check('我第一次见诺诺','','我的原创角色');
check('第一次见诺诺','','原创角色');
check('路明非第一次见诺诺',intro,'其他人物');
check('第一次见诺诺',intro,'User');
check('第一次和诺诺打星际','网上初遇诺诺');
check('路明非在丽晶酒店等面试','丽晶酒店面试');
check('古德里安在丽晶酒店吃早餐','早餐与母亲的信');
check(['初见诺诺','她告诉他走错门了。','我回到餐桌边'],'回到早餐桌');
check('诺诺来电影院解围','诺诺在电影院解围');
check('第一次见芬格尔','初见芬格尔');
check('初见绘里衣','深海初见绘梨衣');
check('路明非拿小黄鸭在源氏重工和绘梨衣相认','源氏重工的小黄鸭');
check('第四部楚子航消失了','消失的楚师兄');
check('龙族Ⅴ第215章','第206—219章');
check('龙族Ⅲ上册正传第一章','世纪婚礼');
check('龙族第三部中册第10章','正义的朋友');
check('龙族第三部第一章','');
check('龙族Ⅴ第235章','');
const memory=check('我在东京塔回忆第一次见诺诺',intro);
assert(memory.some(r=>r.comment==='地点｜东京塔'));
assert(!memory.some(r=>r.comment==='地点｜丽晶酒店'));
const edits={['events|'+intro]:'我的改写'};
assert(select(['第一次见诺诺'],{edits})[0].content.includes('我的改写'));
assert(!select(['第一次见诺诺'])[0].content.includes('我的改写'));
console.log(count,'event retrieval tests passed');
