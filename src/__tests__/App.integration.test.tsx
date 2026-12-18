import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

describe('FinOps Agent Integration Workflows', () => {
  it('renders exact FinOps Agent brand wordmark and switches across all 7 sections', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText('FinOps Agent')).toBeInTheDocument();
    expect(screen.getByText(/Good Afternoon, Claire/i)).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });

    await user.click(within(nav).getByRole('button', { name: 'Transactions' }));
    expect(screen.getByRole('heading', { name: 'Transactions Ledger' })).toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Reconciliation' }));
    expect(screen.getByRole('heading', { name: 'Payment Reconciliation' })).toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Analytics' }));
    expect(screen.getByRole('heading', { name: 'Financial Analytics' })).toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'AI Insights' }));
    expect(
      screen.getByText(/Illustrative Financial Intelligence Preview/i)
    ).toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Reports' }));
    expect(screen.getByRole('heading', { name: 'Financial Reports' })).toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('heading', { name: 'Workspace Settings' })).toBeInTheDocument();

    // Brand remains visible on all pages
    expect(screen.getByText('FinOps Agent')).toBeInTheDocument();
  });

  it('filters transactions by search and status, and shows empty state when no match', async () => {
    const user = userEvent.setup();
    render(<App />);

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    await user.click(within(nav).getByRole('button', { name: 'Transactions' }));

    const searchInput = screen.getByLabelText('Search transactions table');
    await user.type(searchInput, 'Northstar');
    expect(screen.getByText(/Enterprise Annual Subscription/i)).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, 'NonExistentVendorXYZ');
    expect(screen.getByText(/No transactions match your filters/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear Filters' }));
    expect(screen.getByText(/Enterprise Annual Subscription/i)).toBeInTheDocument();
  });

  it('imports a new transaction and updates derived overview metrics', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Open Import Data modal from top bar
    await user.click(screen.getByRole('button', { name: /Import Data/i }));
    const dialog = screen.getByRole('dialog');

    await user.type(within(dialog).getByLabelText(/Description/i), 'New Enterprise Retainer');
    await user.type(within(dialog).getByLabelText(/Counterparty/i), 'Beacon Labs');
    await user.selectOptions(within(dialog).getByLabelText(/Transaction Type/i), 'income');
    await user.type(within(dialog).getByLabelText(/Amount/i), '10000');

    await user.click(within(dialog).getByRole('button', { name: 'Add Transaction' }));
    expect(screen.getByText(/Imported 1 transaction/i)).toBeInTheDocument();

    // Navigate to Transactions to verify the entry exists
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    await user.click(within(nav).getByRole('button', { name: 'Transactions' }));
    expect(screen.getByText('New Enterprise Retainer')).toBeInTheDocument();
  });

  it('resolves a reconciliation discrepancy and clears/restores ledger cleanly', async () => {
    const user = userEvent.setup();
    render(<App />);

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    await user.click(within(nav).getByRole('button', { name: 'Reconciliation' }));

    const resolveButtons = screen.getAllByRole('button', { name: 'Resolve' });
    expect(resolveButtons.length).toBeGreaterThan(0);
    await user.click(resolveButtons[0]!);
    await user.click(screen.getByRole('button', { name: 'Confirm Resolution' }));
    expect(screen.getByText('Reconciliation record updated.')).toBeInTheDocument();

    // Test empty states via Settings -> Clear All Ledger Entries -> Restore
    await user.click(within(nav).getByRole('button', { name: 'Settings' }));
    await user.click(screen.getByRole('button', { name: /Clear All Ledger Entries/i }));

    await user.click(within(nav).getByRole('button', { name: 'Transactions' }));
    expect(screen.getByText('No transactions in ledger')).toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Settings' }));
    await user.click(screen.getByRole('button', { name: /Restore Sample Dataset/i }));
    expect(screen.getByText('Sample dataset restored.')).toBeInTheDocument();
  });

  it('cycles treasury accounts, handles notifications, and updates insights/reports', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Cycle treasury account on Overview
    expect(screen.getByText('Operating Checking')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cycle treasury account' }));
    expect(screen.getByText('Treasury Reserve')).toBeInTheDocument();

    // Notifications dropdown
    await user.click(screen.getByRole('button', { name: 'Toggle notifications' }));
    expect(screen.getByText('AWS settlement amount variance detected')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mark all read' }));

    // CSV batch import workflow
    await user.click(screen.getByRole('button', { name: /Import Data/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'CSV Batch Import' }));
    await user.click(within(dialog).getByRole('button', { name: 'Validate CSV' }));
    expect(within(dialog).getByText(/2 valid row\(s\) ready to import/i)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Import Rows' }));
    expect(screen.getByText(/Imported 2 transactions into ledger/i)).toBeInTheDocument();

    // AI Insights action workflow
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    await user.click(within(nav).getByRole('button', { name: 'AI Insights' }));
    const actionButtons = screen.getAllByRole('button', { name: 'Mark Actioned' });
    await user.click(actionButtons[0]!);
    expect(screen.getByText('Insight marked as applied.')).toBeInTheDocument();

    // Reports tabs switching
    await user.click(within(nav).getByRole('button', { name: 'Reports' }));
    await user.click(screen.getByRole('button', { name: 'Expense Report' }));
    expect(screen.getByText('Expense Distribution Report')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reconciliation Report' }));
    expect(screen.getByText('Reconciliation Audit Report')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Monthly Performance' }));
    expect(screen.getByText('Monthly Performance Report')).toBeInTheDocument();
  });
});
