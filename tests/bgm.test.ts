import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAP_BGM_TRACKS, midiToHz } from "../src/components/battle/bgm-tracks.ts";
import type { CefrLevel } from "../src/types/content.ts";

const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2"];

describe("Battle map BGM tracks", () => {
  it("chuyển đổi MIDI sang tần số Hz chính xác", () => {
    assert.equal(Math.round(midiToHz(69)), 440); // A4
    assert.equal(Math.round(midiToHz(81)), 880); // A5
    assert.equal(Math.round(midiToHz(60) * 100) / 100, 261.63); // C4
  });

  it("đủ 4 bản nhạc riêng biệt cho A1–B2 và khớp độ dài bước nhịp", () => {
    const titles = new Set<string>();
    for (const lvl of LEVELS) {
      const track = MAP_BGM_TRACKS[lvl];
      assert.ok(track, `Thiếu nhạc cho map ${lvl}`);
      assert.equal(track.level, lvl);
      assert.ok(track.bpm >= 80 && track.bpm <= 180);
      assert.equal(track.lead.length, track.stepsPerLoop, `${lvl}.lead sai độ dài`);
      assert.equal(track.arp.length, track.stepsPerLoop, `${lvl}.arp sai độ dài`);
      assert.equal(track.bass.length, track.stepsPerLoop, `${lvl}.bass sai độ dài`);
      assert.equal(track.drums.length, track.stepsPerLoop, `${lvl}.drums sai độ dài`);
      titles.add(track.title);

      for (const note of [...track.lead, ...track.arp, ...track.bass]) {
        if (note !== null) {
          assert.ok(note >= 24 && note <= 108, `${lvl} có nốt MIDI ngoài dải: ${note}`);
        }
      }
      for (const [stepStr, pad] of Object.entries(track.pads)) {
        const step = Number(stepStr);
        assert.ok(step >= 0 && step < track.stepsPerLoop, `${lvl} pad step ngoài dải: ${step}`);
        assert.ok(pad.notes.length >= 2 && pad.durationSteps > 0);
      }
    }
    assert.equal(titles.size, 4, "4 map phải có 4 tên bản nhạc riêng biệt");
  });
});
