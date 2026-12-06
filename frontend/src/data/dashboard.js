// data/dummy-dashboard.js

// Pemasukan per tanggal (hanya hari yang ada isinya, sisanya otomatis 0)
// Bentuk kurva (satuan relatif), tren naik dengan sedikit naik-turun

const INCOME_SHAPE = [
  5, 6, 7, 8, 9, 11, 13, 15, 18, 21, 25, 30, 36, 43, 52, 63, 76, 92, 111, 134,
  162, 196, 237, 287, 347, 420, 508, 615, 745,
];

// Pengali nominal: ubah ini untuk menaikkan atau menurunkan semua angka
const INCOME_SCALE = 4000;
const daily = INCOME_SHAPE.map((v, i) => ({
  date: `2026-11-${String(i + 1).padStart(2, "0")}`,
  amount: v * INCOME_SCALE,
}));

export const dummyDashboard = {
  data: {
    timezone: "Asia/Jakarta",
    generated_at: "2026-11-29T10:00:00.000Z",

    metrics: {
      overdue_tasks: 3,
      sessions_next_7_days: 7,
      editing_in_progress: 2,
      unpaid_bookings: 5,
      bookings_this_month: 10,
      total_receivable: 7300000,
    },

    income: {
      from: "2026-11-01",
      to: "2026-11-29",
      total: daily.reduce((sum, d) => sum + d.amount, 0), // 4.700.000
      daily,
    },

    tasks_today: {
      total: 4,
      items: [
        {
          type: "WORKFLOW",
          workflow: "Seleksi",
          workflow_booking_id: "wb-0001",
          booking_id: "01JDBK0000000000000000001",
          name: "Rina",
          location: "Kampus UGM",
          deadline: "2026-11-29T05:00:00.000Z",
        },
        {
          type: "WORKFLOW",
          workflow: "Editing",
          workflow_booking_id: "wb-0002",
          booking_id: "01JDBK0000000000000000002",
          name: "Dimas",
          location: "Studio Jogja",
          deadline: "2026-11-29T11:00:00.000Z",
        },
        {
          type: "SESSION",
          booking_id: "01JDBK0000000000000000004",
          name: "Ayu",
          location: "Taman Sari",
          start_at: "2026-11-29T13:00:00.000Z",
          end_at: "2026-11-29T15:00:00.000Z",
          checklist_remaining: 2,
        },
      ],
    },

    follow_ups: {
      total: 3,
      items: [
        {
          booking_id: "01JDBK0000000000000000005",
          name: "Budi",
          whatsapp: "081234567801",
          location: "Studio",
          start_at: "2026-11-30T03:00:00.000Z",
          days_before: 1,
        },
        {
          booking_id: "01JDBK0000000000000000006",
          name: "Sekar",
          whatsapp: "081234567802",
          location: "Pantai Parangtritis",
          start_at: "2026-12-02T01:00:00.000Z",
          days_before: 3,
        },
        {
          booking_id: "01JDBK0000000000000000007",
          name: "Fajar",
          whatsapp: "081234567803",
          location: "Kampus UNY",
          start_at: "2026-12-06T06:00:00.000Z",
          days_before: 7,
        },
      ],
    },

    unpaid_clients: {
      total: 7,
      items: [
        {
          customer_id: "cus-0001",
          name: "Siti",
          whatsapp: "081234567805",
          receivable: 3000000,
        },
        {
          customer_id: "cus-0002",
          name: "Andi",
          whatsapp: "081234567806",
          receivable: 2000000,
        },
        {
          customer_id: "cus-0003",
          name: "Dewi",
          whatsapp: "081234567807",
          receivable: 1300000,
        },
        {
          customer_id: "cus-0004",
          name: "Rudi",
          whatsapp: "081234567808",
          receivable: 1000000,
        },
        {
          customer_id: "cus-0005",
          name: "Nadia",
          whatsapp: "081234567809",
          receivable: 2500000,
        },
        {
          customer_id: "cus-0006",
          name: "Rizky",
          whatsapp: "081234567810",
          receivable: 1750000,
        },
        {
          customer_id: "cus-0007",
          name: "Putri",
          whatsapp: "081234567811",
          receivable: 850000,
        },
      ],
    },
  },
};
