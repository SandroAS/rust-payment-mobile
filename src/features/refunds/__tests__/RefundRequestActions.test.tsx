import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { api } from '@/api';
import { ApiError } from '@/api/client';
import type { ApproveRefundResponse } from '@/api/types';
import { refundRequest, renderWithProviders } from '@/test/utils';

import { RefundRequestActions } from '../RefundRequestActions';

const FIXED_KEY = '00000000-0000-4000-8000-000000000000'; // from the expo-crypto mock

describe('<RefundRequestActions />', () => {
  afterEach(() => jest.restoreAllMocks());

  it('renders nothing for a request that is no longer pending', async () => {
    await renderWithProviders(<RefundRequestActions request={{ ...refundRequest, status: 'approved' }} />);
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
  });

  it('approves after confirmation, sending a generated Idempotency-Key', async () => {
    const approve = jest
      .spyOn(api.refundRequests, 'approve')
      .mockResolvedValue({} as ApproveRefundResponse);
    const { queryClient } = await renderWithProviders(<RefundRequestActions request={refundRequest} />);
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    await fireEvent.press(screen.getByRole('button', { name: 'Approve' }));
    // Nothing is sent before the explicit confirmation.
    expect(approve).not.toHaveBeenCalled();
    expect(screen.getByText(/Refund R\$\s199,90 to the customer\?/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Confirm refund' }));

    await waitFor(() => expect(approve).toHaveBeenCalledWith('rr-1', FIXED_KEY));
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['refund-requests'] }));
  });

  it('reuses the same Idempotency-Key when retrying a failed approval', async () => {
    const approve = jest
      .spyOn(api.refundRequests, 'approve')
      .mockRejectedValueOnce(new ApiError(502, 'gateway_error', 'Gateway timeout'))
      .mockResolvedValueOnce({} as ApproveRefundResponse);
    await renderWithProviders(<RefundRequestActions request={refundRequest} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Approve' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm refund' }));
    expect(await screen.findByText('Gateway timeout')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Confirm refund' }));
    await waitFor(() => expect(approve).toHaveBeenCalledTimes(2));
    expect(approve.mock.calls[0]![1]).toBe(approve.mock.calls[1]![1]);
  });

  it('requires a reason before rejecting', async () => {
    const reject = jest.spyOn(api.refundRequests, 'reject');
    await renderWithProviders(<RefundRequestActions request={refundRequest} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Reject' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm rejection' }));

    expect(screen.getByText('Tell the customer why (min. 3 characters)')).toBeOnTheScreen();
    expect(reject).not.toHaveBeenCalled();
  });

  it('rejects with the trimmed reason', async () => {
    const reject = jest
      .spyOn(api.refundRequests, 'reject')
      .mockResolvedValue({ ...refundRequest, status: 'rejected', rejection_reason: 'Product was used' });
    await renderWithProviders(<RefundRequestActions request={refundRequest} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Reject' }));
    await fireEvent.changeText(screen.getByLabelText('Rejection reason'), '  Product was used ');
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm rejection' }));

    await waitFor(() => expect(reject).toHaveBeenCalledWith('rr-1', 'Product was used'));
  });

  it('shows the API error when approval is refused (409 invalid_state)', async () => {
    jest
      .spyOn(api.refundRequests, 'approve')
      .mockRejectedValue(new ApiError(409, 'invalid_state', 'refund request is not pending'));
    await renderWithProviders(<RefundRequestActions request={refundRequest} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Approve' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm refund' }));

    expect(await screen.findByText('refund request is not pending')).toBeOnTheScreen();
  });
});
