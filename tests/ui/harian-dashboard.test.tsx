import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HarianProvider } from '@/components/harian/HarianProvider';
import { HarianDashboard } from '@/components/harian/HarianDashboard';

vi.mock('recharts', async () => {
  const React = await import('react');
  const Stub = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
  return {
    ResponsiveContainer: Stub,
    BarChart: Stub,
    Bar: Stub,
    PieChart: Stub,
    Pie: Stub,
    Cell: Stub,
    LineChart: Stub,
    Line: Stub,
    XAxis: Stub,
    YAxis: Stub,
    CartesianGrid: Stub,
    Tooltip: Stub,
    ReferenceLine: Stub,
  };
});

describe('HarianDashboard', () => {
  it('renders 3 summary cards, period filter, and 3 core chart sections', () => {
    render(
      <HarianProvider
        isPreview={false}
        initialData={{
          wallets: [{ id: 'w1', nama: 'Tunai', jenis: 'tunai', saldo_awal: 500_000 }],
          categories: [{ id: 'c1', nama: 'Gaji', jenis: 'masuk' }],
          transactions: [],
        }}
      >
        <HarianDashboard />
      </HarianProvider>
    );

    expect(screen.queryByText('Total Saldo')).toBeNull();
    expect(screen.getByText('Pemasukan Periode Ini')).toBeInTheDocument();
    expect(screen.getByText('Pengeluaran Periode Ini')).toBeInTheDocument();
    expect(screen.getByText('Rata-rata Pengeluaran / hari')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Filter periode' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '7 Hari' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bulan Lalu' })).toBeInTheDocument();
    expect(screen.getByText('Pemasukan vs Pengeluaran')).toBeInTheDocument();
    expect(screen.getByText('Pengeluaran per Kategori')).toBeInTheDocument();
    expect(screen.getByText('Rata-rata Pengeluaran Harian')).toBeInTheDocument();
    expect(screen.getByText('Tren Saldo')).toBeInTheDocument();
    expect(screen.getAllByRole('group', { name: 'Tipe grafik' })).toHaveLength(2);
  });
});
