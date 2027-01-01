import test from 'node:test';
import assert from 'node:assert/strict';
import {tour} from '../tools/tour.mjs';

test('the invitation uses four inert app screens with local examples',()=>{
 const {html,css}=tour();
 assert.deepEqual([...html.matchAll(/<template id="demo-(\w+)"/g)].map(m=>m[1]),['snap','radar','collect','fly']);
 assert.equal(html.match(/ inert>/g)?.length,4);
 for(const cls of ['sample-plane','tower-blip','card-power-stats','flight-pad'])assert.ok(html.includes(cls));
 assert.deepEqual([...html.matchAll(/ src="([^"]+)"/g)].map(m=>m[1]),Array(2).fill('../cards/fleet/c172.webp'));
 assert.doesNotMatch(html,/<video|<iframe|<script| style=|<a /i);
 assert.doesNotMatch(css,/url\(/i);
});
