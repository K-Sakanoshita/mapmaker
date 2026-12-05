const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
let button, controls, image, removed = [];
const box = vm.createContext({
    document:require('./helpers/dom.cjs').document, URL, console, glot: { get: () => '閉じる' }, map: { closePopup() {}, removeLayer(marker) { removed.push(marker); } },
    QRCode: class { svg() { return '<svg></svg>'; } },
    MapEngine: {
        LatLng: class {}, divIcon(options) {
            button = options.html.querySelector(".wiki-article-close");
            controls = options.html.querySelector(".wiki-article-controls");
            image = options.html.querySelector("img");
            return options;
        },
        marker() {
            return { addTo() {}, getElement: () => ({ querySelector: () => button }) };
        }
    }
});
vm.runInContext(fs.readFileSync('lib/application/poi-controller.js', 'utf8'), box);
const marker = box.Marker = vm.runInContext('new MarkerControl()', box);
const original = { mapmaker_id: 'node/1' };
marker.markers.wikipedia = [original];
const add = (...images) => marker.qr_add('wikipedia', 'node/1', 'https://example.org', {lat:35,lng:135}, ['Article', ...images]);
const commons = 'https://upload.wikimedia.org/wikipedia/commons';
const thumbnail = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Shin-%C5%8Csaka_Station.jpg/320px-Shin-%C5%8Csaka_Station.jpg?utm_content=thumbnail';
const fullSize = commons + '/a/a0/Test.jpg';
add({source: thumbnail}, {source: fullSize});
assert.equal(image.src, thumbnail.replace('320px-', '330px-'));
image.events.error();
assert.equal(image.src, fullSize);
assert.equal(marker.wikipediaThumbnailURL(thumbnail.replace('320px-', '250px-')), thumbnail.replace('320px-', '250px-'));
assert.equal(marker.wikipediaThumbnailURL('https://example.org/Test.jpg'), '');
assert.equal(marker.wikipediaThumbnailURL(thumbnail.replace('thumb.wikimedia.org', 'thumb.wikimedia.org.example.test')), '');
assert.equal(marker.wikipediaThumbnailURL(thumbnail.replace('https:', 'http:')), '');
assert.equal(button.className, 'wiki-article-close');
assert.equal(button.attributes['aria-label'], '閉じる');
assert.match(button.innerHTML, /<svg .*aria-hidden="true"/);
const article = marker.markers.wikipedia[0][1];
assert.equal(marker.markers.wikipedia[0][0], original);
for (const name of ['pointerdown','mousedown','touchstart','dblclick']) {
    let stopped = false;
    controls.events[name]({ stopPropagation() { stopped = true; } });
    assert.ok(stopped, `${name} does not start map/marker interaction`);
}
let prevented = false, stopped = false;
button.events.click({preventDefault() { prevented = true; }, stopPropagation() { stopped = true; }});
assert.ok(prevented && stopped);
assert.equal(removed[0], article);
assert.equal(marker.get('wikipedia', 'node/1'), original, 'original marker remains usable');
add();
assert.equal(image, null);
assert.equal(marker.markers.wikipedia[0][0], original, 'article can be added again after closing');
const reopened = marker.markers.wikipedia[0][1];
const replacement = { mapmaker_id: 'node/1' };
marker.markers.wikipedia[0] = replacement;
button.events.click({preventDefault() {}, stopPropagation() {}});
assert.equal(removed.at(-1), reopened, 'closing still removes the card after the POI marker is replaced');
assert.equal(marker.get('wikipedia', 'node/1'), replacement);
marker.markers.wikipedia = [];
add();
assert.deepEqual(Object.keys(marker.markers.wikipedia), [], 'a late response cannot add a card for a removed POI');
console.log('PASS article close preserves original marker, prevents dragging and permits reopening');
