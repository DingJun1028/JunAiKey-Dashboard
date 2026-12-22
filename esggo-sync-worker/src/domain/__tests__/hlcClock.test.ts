import { describe, it, expect } from 'vitest';
import { HlcClock, parseHlc, formatHlc } from '../hlcClock';

describe('HlcClock', () => {
  it('1. 應正確格式化並解析合法的 HLC 字串', () => {
    const hlc = formatHlc(1734840000000, 7, 'web-client-01');
    expect(hlc).toBe('1734840000000:0007:web-client-01');

    expect(parseHlc(hlc)).toEqual({
      physicalMs: 1734840000000,
      counter: 7,
      nodeId: 'web-client-01',
    });
    expect(parseHlc('invalid-hlc-string')).toBeNull();
  });

  it('2. 在同一毫秒內連續呼叫 tick() 時，邏輯計數器應嚴格遞增', () => {
    const clock = new HlcClock('node-a');
    const fixedTime = 1734840000000;

    expect(clock.tick(fixedTime)).toBe('1734840000000:0000:node-a');
    expect(clock.tick(fixedTime)).toBe('1734840000000:0001:node-a');
    expect(clock.tick(fixedTime)).toBe('1734840000000:0002:node-a');
  });

  it('3. 當物理時間前進時，計數器應歸零並更新物理毫秒', () => {
    const clock = new HlcClock('node-a');

    expect(clock.tick(1734840000000)).toBe('1734840000000:0000:node-a');
    expect(clock.tick(1734840000000)).toBe('1734840000000:0001:node-a');
    expect(clock.tick(1734840000005)).toBe('1734840000005:0000:node-a');
  });

  it('4. 系統時間往回跳（倒退）時，應保持單調遞增不退回舊值', () => {
    const clock = new HlcClock('node-a');

    const t1 = clock.tick(1734840001000);
    // 模擬裝置系統時間被調慢 500ms
    const t2 = clock.tick(1734840000500);

    expect(t1).toBe('1734840001000:0000:node-a');
    expect(t2).toBe('1734840001000:0001:node-a');
    expect(t2 > t1).toBe(true);
  });

  it('5. 同一毫秒內計數器超過 9999 時，應強制進位 1ms 並歸零', () => {
    const clock = new HlcClock('node-a', '1734840000000:9999:node-a');

    const next = clock.tick(1734840000000);
    expect(next).toBe('1734840000001:0000:node-a');
  });

  it('6. receive() 收到較快的遠端時鐘時，應追上遠端時間並遞增計數器', () => {
    const clock = new HlcClock('local-01');
    const now = 1734840000000;

    clock.tick(now); // 1734840000000:0000:local-01

    const afterReceive = clock.receive('1734840000500:0003:remote-02', now);
    expect(afterReceive).toBe('1734840000500:0004:local-01');

    // 本地時間尚未追上時，後續 tick() 應繼續維持單調遞增
    expect(clock.tick(now + 10)).toBe('1734840000500:0005:local-01');
  });

  it('7. receive() 收到超過 maxDriftMs 的未來時鐘或非法格式時應拋出錯誤', () => {
    const clock = new HlcClock('local-01', undefined, 5_000); // 上限 5 秒
    const now = 1734840000000;

    expect(() => clock.receive('bad-format', now)).toThrow(/Invalid remote HLC format/);

    // 遠端時間超前 10 秒，超過 5 秒上限
    const tooFarFuture = formatHlc(now + 10_000, 0, 'remote-bad');
    expect(() => clock.receive(tooFarFuture, now)).toThrow(/drift exceeded limit/);
  });

  it('8. 透過 initialHlc 還原持久化狀態後，能接續產生較新的時間戳', () => {
    const persisted = '1734840000900:0005:web-01';
    const restoredClock = new HlcClock('web-01', persisted);

    expect(restoredClock.current()).toBe(persisted);
    expect(restoredClock.tick(1734840000100)).toBe('1734840000900:0006:web-01');
  });
});
