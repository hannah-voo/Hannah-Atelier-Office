// Kiểm thử logic lịch theo dõi việc (lich.js): ngày theo giờ VN, lưới tháng (thứ Hai đầu tuần), tuần, gom việc theo
// ngày đến hạn và ngày hoàn thành, đếm theo tổ chức, việc không có hạn, danh sách rỗng.
// Dữ liệu dưới đây là mẫu để kiểm thử, có cấu trúc giống /viec, không phải việc thật của văn phòng.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const L = require(fileURLToPath(new URL('../lich.js', import.meta.url)));

test('ngayVN: mốc có múi giờ +07:00 lấy đúng ngày địa phương, kể cả khi UTC đã sang ngày khác', () => {
  // 00:30 ngày 2/12 giờ VN = 17:30 UTC ngày 1/12: vẫn là ngày 2/12
  assert.equal(L.ngayVN('2026-12-02T00:30:00+07:00'), '2026-12-02');
  assert.equal(L.ngayVN('2026-11-29T09:00:00+07:00'), '2026-11-29');
  assert.equal(L.ngayVN('2026-11-30T23:59:00+07:00'), '2026-11-30');
});

test('ngayVN: giá trị rỗng, null hoặc sai định dạng trả về null', () => {
  assert.equal(L.ngayVN(null), null);
  assert.equal(L.ngayVN(''), null);
  assert.equal(L.ngayVN(undefined), null);
  assert.equal(L.ngayVN('không phải ngày'), null);
});

test('homNay theo giờ VN: 23:30 UTC ngày 30/11 là 06:30 ngày 1/12 giờ VN', () => {
  assert.equal(L.homNay(Date.parse('2026-11-30T23:30:00Z')), '2026-12-01');
});

test('luoiThang: tháng 12/2026 bắt đầu thứ Ba nên có ô tháng trước; tuần đủ 7 ô, luôn có 4 đến 6 tuần', () => {
  const tuan = L.luoiThang(2026, 12);
  assert.ok(tuan.length >= 5 && tuan.length <= 6);
  tuan.forEach((w) => assert.equal(w.length, 7));
  // Thứ Hai đầu tiên của lưới là 30/11/2026 (tháng 12/2026 bắt đầu thứ Ba 1/12)
  assert.equal(tuan[0][0].key, '2026-11-30');
  assert.equal(tuan[0][0].trongThang, false);
  assert.equal(tuan[0][1].key, '2026-12-01');
  assert.equal(tuan[0][1].trongThang, true);
  // Mỗi ngày của tháng xuất hiện đúng một lần
  const trong = tuan.flat().filter((c) => c.trongThang).map((c) => c.key);
  assert.equal(trong.length, 31);
  assert.equal(new Set(trong).size, 31);
});

test('luoiThang: tháng bắt đầu đúng thứ Hai thì không có ô tháng trước ở hàng đầu', () => {
  // 1/6/2026 là thứ Hai
  const tuan = L.luoiThang(2026, 6);
  assert.equal(tuan[0][0].key, '2026-06-01');
  assert.equal(tuan[0][0].trongThang, true);
});

test('tuanChua: trả về bảy ngày từ thứ Hai đến Chủ nhật', () => {
  // 4/12/2026 là thứ Sáu, tuần bắt đầu 30/11 và kết thúc 6/12
  const w = L.tuanChua('2026-12-04');
  assert.deepEqual(w, ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
});

test('thangCua và dichThang: đổi tháng qua năm đúng', () => {
  assert.deepEqual(L.thangCua('2026-12-04'), { nam: 2026, thang: 12 });
  assert.equal(L.thangCua('hỏng'), null);
  assert.deepEqual(L.dichThang(2026, 12, 1), { nam: 2027, thang: 1 });
  assert.deepEqual(L.dichThang(2027, 1, -1), { nam: 2026, thang: 12 });
});

// Việc mẫu: cấu trúc giống /viec (dept, status, deadline, doneAt)
const VIEC_MAU = [
  { id: 'BQ-01', dept: 'bq', status: 'done', deadline: '2026-11-14T18:00:00+07:00', doneAt: '2026-11-26T01:10:20+07:00' },
  { id: 'BQ-02', dept: 'bq', status: 'done', deadline: '2026-11-26T18:00:00+07:00', doneAt: '2026-11-26T09:00:00+07:00' },
  { id: 'A-01', dept: 'mka', status: 'done', deadline: '2026-11-26T20:00:00+07:00', doneAt: '2026-11-26T20:30:00+07:00' },
  { id: 'E-01', dept: 'el', status: 'doing', deadline: '2026-12-01T18:00:00+07:00', doneAt: null },
  { id: 'E-02', dept: 'el', status: 'late', deadline: '2026-11-29T09:00:00+07:00', doneAt: null },
  { id: 'C-01', dept: 'cmd', status: 'doing', deadline: null, doneAt: null },
  { id: 'C-02', dept: 'cmd', status: 'done', deadline: null, doneAt: '2026-12-01T08:00:00+07:00' },
];

test('gomViec: việc chưa xong đặt theo ngày đến hạn; việc đã xong chỉ đặt theo ngày hoàn thành', () => {
  const g = L.gomViec(VIEC_MAU, (t) => t.dept);
  assert.equal(g.tong, 7);
  // 26/11: ba việc đã xong (BQ-02, A-01 có hạn 26/11) nên không nằm ở "đến hạn"
  assert.deepEqual(g.ngay['2026-11-26'].han, []);
  // BQ-01 xong ngày 26/11 (01:10 VN) dù hạn là 14/11: ba việc xong trong ngày 26/11
  assert.deepEqual(g.ngay['2026-11-26'].xong.map((t) => t.id).sort(), ['A-01', 'BQ-01', 'BQ-02']);
  // BQ-01 đã xong nên không còn ở "đến hạn" ngày 14/11
  assert.equal(g.ngay['2026-11-14'], undefined);
  // Việc chưa xong vẫn nằm ở "đến hạn" đúng ngày hạn
  assert.deepEqual(g.ngay['2026-11-29'].han.map((t) => t.id), ['E-02']);
  assert.deepEqual(g.ngay['2026-12-01'].han.map((t) => t.id), ['E-01']);
});

test('gomViec: việc đã xong (kể cả trạng thái gốc COMPLETED) không bao giờ nằm trong "đến hạn"', () => {
  const tasks = [
    { id: 'D-1', dept: 'cmd', status: 'done', deadline: '2026-12-05T18:00:00+07:00', doneAt: '2026-12-05T10:00:00+07:00' },
    { id: 'D-2', dept: 'cmd', status: 'doing', raw: 'COMPLETED', deadline: '2026-12-05T18:00:00+07:00', doneAt: '2026-12-05T11:00:00+07:00' },
  ];
  const g = L.gomViec(tasks, (t) => t.dept);
  assert.deepEqual(g.ngay['2026-12-05'].han, []);
  assert.deepEqual(g.ngay['2026-12-05'].xong.map((t) => t.id), ['D-1', 'D-2']);
});

test('laXong: mọi nhãn hoàn thành (Xong, Hoàn thành, done, COMPLETED) đều tính là đã xong, không phân biệt hoa thường và dấu', () => {
  for (const raw of ['COMPLETED', 'completed', 'Xong', 'Hoàn thành', 'Hoàn Thành', 'Hoàn thành ', 'done', 'DONE']) {
    assert.equal(L.laXong({ status: 'doing', raw }), true, `raw=${raw}`);
  }
  // status 'done' đã chuẩn hoá vẫn tính là xong, dù nhãn gốc là gì
  assert.equal(L.laXong({ status: 'done', raw: 'ASSIGNED' }), true);
  assert.equal(L.laXong({ status: 'done' }), true);
  // Việc chưa xong, hoặc không có nhãn, không tính là xong
  assert.equal(L.laXong({ status: 'doing', raw: 'IN_PROGRESS' }), false);
  assert.equal(L.laXong({ status: 'late', raw: 'Trễ hạn' }), false);
  assert.equal(L.laXong({ status: 'doing' }), false);
  assert.equal(L.laXong(null), false);
});

test('gomViec: việc đã xong theo nhãn Hoàn thành (status chưa done) đi vào "agent báo xong", không vào "đến hạn"', () => {
  // Giống A-34: hạn 05/12, agent báo xong 05/12; nhãn gốc là "Hoàn thành" nhưng status chưa chuẩn hoá
  const tasks = [
    { id: 'A-34', dept: 'cmd', status: 'doing', raw: 'Hoàn thành', deadline: '2026-12-05T18:00:00+07:00', doneAt: '2026-12-05T15:20:00+07:00' },
    { id: 'AT-17', dept: 'bq', status: 'done', raw: 'Xong', deadline: '2026-12-05T18:00:00+07:00', doneAt: '2026-12-05T14:00:00+07:00' },
    { id: 'AT-20', dept: 'el', status: 'doing', raw: 'COMPLETED', deadline: '2026-12-05T18:00:00+07:00', doneAt: '2026-12-05T13:00:00+07:00' },
    { id: 'X-1', dept: 'cmd', status: 'doing', raw: 'IN_PROGRESS', deadline: '2026-12-05T18:00:00+07:00' },
  ];
  const g = L.gomViec(tasks, (t) => t.dept);
  assert.deepEqual(g.ngay['2026-12-05'].han.map((t) => t.id), ['X-1']);
  assert.deepEqual(g.ngay['2026-12-05'].xong.map((t) => t.id).sort(), ['A-34', 'AT-17', 'AT-20']);
  // Mỗi việc chỉ xuất hiện đúng một lần trên lịch
  const tatCa = Object.values(g.ngay).flatMap((e) => [...e.han, ...e.xong].map((t) => t.id));
  assert.equal(tatCa.filter((id) => id === 'A-34').length, 1);
});

test('gomViec: đếm theo tổ chức trong từng ngày (hạn và xong tách riêng)', () => {
  const g = L.gomViec(VIEC_MAU, (t) => t.dept);
  assert.deepEqual(g.ngay['2026-11-26'].theoTo.bq, { han: 0, xong: 2 });
  assert.deepEqual(g.ngay['2026-11-26'].theoTo.mka, { han: 0, xong: 1 });
  assert.deepEqual(g.ngay['2026-11-29'].theoTo.el, { han: 1, xong: 0 });
  // Ngày 1/12: hạn của E-01 (el), xong của C-02 (cmd)
  assert.deepEqual(g.ngay['2026-12-01'].theoTo, { el: { han: 1, xong: 0 }, cmd: { han: 0, xong: 1 } });
});

test('gomViec: việc không có hạn không vào lịch nhưng được đếm; việc đang làm không có ngày xong', () => {
  const g = L.gomViec(VIEC_MAU, (t) => t.dept);
  assert.equal(g.khongCoHan, 1); // C-01 chưa xong và không có hạn; C-02 đã xong nên được tính ở cột xong
  const tatCa = Object.values(g.ngay).flatMap((e) => e.han.map((t) => t.id));
  assert.ok(!tatCa.includes('C-01'));
  const xongTatCa = Object.values(g.ngay).flatMap((e) => e.xong.map((t) => t.id));
  assert.ok(xongTatCa.includes('C-02'));
  assert.ok(!xongTatCa.includes('E-01'));
});

test('gomViec: dùng orgOf khi việc không có trường dept (tra theo agent)', () => {
  const agents = { 'bq-12': 'bq' };
  const tasks = [{ id: 'X-1', agent: 'bq-12', status: 'doing', deadline: '2026-12-03T10:00:00+07:00', doneAt: null }];
  const g = L.gomViec(tasks, (t) => agents[t.agent] || 'khac');
  assert.deepEqual(g.ngay['2026-12-03'].theoTo, { bq: { han: 1, xong: 0 } });
});

test('gomViec: danh sách rỗng hoặc không phải mảng thì không có ngày nào (trạng thái trống)', () => {
  const g = L.gomViec([], (t) => t.dept);
  assert.deepEqual(g, { ngay: {}, khongCoHan: 0, tong: 0 });
  const g2 = L.gomViec(undefined, (t) => t.dept);
  assert.equal(g2.tong, 0);
  assert.deepEqual(g2.ngay, {});
});

test('demTheoTo: cộng số việc theo tổ chức cho cả tuần', () => {
  const g = L.gomViec(VIEC_MAU, (t) => t.dept);
  // Tuần 23/11 đến 29/11 chứa 26/11 (BQ-01, BQ-02, A-01 xong) và 29/11 (E-02 đến hạn, chưa xong)
  const tuan = L.tuanChua('2026-11-26');
  assert.deepEqual(L.demTheoTo(g, tuan), {
    bq: { han: 0, xong: 2 },
    mka: { han: 0, xong: 1 },
    el: { han: 1, xong: 0 },
  });
});

test('gomTre: việc chưa xong có hạn trước hôm nay là trễ hạn, sắp theo hạn tăng dần', () => {
  const tasks = [
    { id: 'T-1', dept: 'bq', status: 'doing', deadline: '2026-12-10T18:00:00+07:00', doneAt: null },
    { id: 'T-2', dept: 'el', status: 'late', raw: 'Trễ hạn', deadline: '2026-12-05T09:00:00+07:00', doneAt: null },
    { id: 'T-3', dept: 'cmd', status: 'doing', deadline: '2026-12-15T23:00:00+07:00', doneAt: null },
    { id: 'T-4', dept: 'cmd', status: 'doing', deadline: '2026-12-20T18:00:00+07:00', doneAt: null },
  ];
  const tre = L.gomTre(tasks, (t) => t.dept, '2026-12-15');
  assert.deepEqual(tre.map((t) => t.id), ['T-2', 'T-1']);
});

test('gomTre: xem một ngày đã qua thì việc có hạn đúng ngày đó không được đếm lại ở "trễ hạn"', () => {
  // Xem 19/12 (hôm nay 20/12): T-A có hạn 19/12 đã nằm ở "đến hạn" của 19/12, không được lặp ở "trễ hạn"
  const tasks = [
    { id: 'T-A', dept: 'cmd', status: 'doing', deadline: '2026-12-19T09:00:00+07:00', doneAt: null },
    { id: 'T-B', dept: 'cmd', status: 'late', raw: 'Trễ hạn', deadline: '2026-12-18T09:00:00+07:00', doneAt: null },
  ];
  const orgOf = (t) => t.dept;
  const g = L.gomViec(tasks, orgOf);
  assert.deepEqual(g.ngay['2026-12-19'].han.map((t) => t.id), ['T-A']);
  assert.deepEqual(L.gomTre(tasks, orgOf, '2026-12-20', '2026-12-19').map((t) => t.id), ['T-B']);
  // Không truyền ngày xem (hoặc xem hôm nay) thì giữ nguyên hành vi cũ
  assert.deepEqual(L.gomTre(tasks, orgOf, '2026-12-20').map((t) => t.id), ['T-B', 'T-A']);
  assert.deepEqual(L.gomTre(tasks, orgOf, '2026-12-20', '2026-12-20').map((t) => t.id), ['T-B', 'T-A']);
});

test('gomTre: việc đã xong (agent báo xong muộn) không bao giờ là trễ hạn, dù hạn đã qua', () => {
  const tasks = [
    { id: 'D-1', dept: 'cmd', status: 'done', deadline: '2026-12-01T18:00:00+07:00', doneAt: '2026-12-02T10:00:00+07:00' },
    { id: 'D-2', dept: 'cmd', status: 'doing', raw: 'Hoàn thành', deadline: '2026-12-01T18:00:00+07:00', doneAt: '2026-12-02T11:00:00+07:00' },
    { id: 'D-3', dept: 'cmd', status: 'doing', raw: 'COMPLETED', deadline: '2026-12-01T18:00:00+07:00', doneAt: null },
  ];
  assert.deepEqual(L.gomTre(tasks, (t) => t.dept, '2026-12-15'), []);
  // Vẫn nằm đúng ở "agent báo xong" theo ngày hoàn thành
  const g = L.gomViec(tasks, (t) => t.dept);
  assert.deepEqual(g.ngay['2026-12-02'].xong.map((t) => t.id).sort(), ['D-1', 'D-2']);
});

test('gomTre: việc đã huỷ, việc không có hạn và việc đúng hạn hôm nay không phải trễ hạn', () => {
  const tasks = [
    { id: 'H-1', dept: 'bq', status: 'doing', raw: 'Đã huỷ', deadline: '2026-12-01T18:00:00+07:00', doneAt: null },
    { id: 'H-2', dept: 'bq', status: 'doing', raw: 'CANCELLED', deadline: '2026-12-01T18:00:00+07:00', doneAt: null },
    { id: 'H-3', dept: 'bq', status: 'doing', deadline: null, doneAt: null },
    { id: 'H-4', dept: 'bq', status: 'doing', deadline: '2026-12-15T18:00:00+07:00', doneAt: null },
  ];
  assert.deepEqual(L.gomTre(tasks, (t) => t.dept, '2026-12-15'), []);
});

test('gomTre: danh sách rỗng hoặc không phải mảng trả về mảng rỗng', () => {
  assert.deepEqual(L.gomTre([], (t) => t.dept, '2026-12-15'), []);
  assert.deepEqual(L.gomTre(undefined, (t) => t.dept, '2026-12-15'), []);
});
