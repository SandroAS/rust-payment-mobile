import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ProductForm } from '../ProductForm';
import { formToPayload, productFormSchema, productToForm } from '../productSchema';
import { product } from '@/test/utils';

describe('productFormSchema', () => {
  const base = { name: 'Course', description: '', price: '199,90', active: true };

  it('accepts a valid product', () => {
    expect(productFormSchema.safeParse(base).success).toBe(true);
  });

  it.each([
    [{ name: '  ' }, 'Name is required'],
    [{ price: '' }, 'Price is required'],
    [{ price: 'abc' }, 'Enter a valid amount, e.g. 199,90'],
    [{ price: '0,00' }, 'Price must be greater than zero'],
  ])('rejects %p', (override, message) => {
    const result = productFormSchema.safeParse({ ...base, ...override });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.message)).toContain(message);
  });
});

describe('formToPayload / productToForm', () => {
  it('converts BRL text to integer cents and blank description to null', () => {
    expect(formToPayload({ name: ' Course ', description: '  ', price: '1.234,56', active: false })).toEqual({
      name: 'Course',
      description: null,
      price_cents: 123456,
      currency: 'BRL',
      active: false,
    });
  });

  it('turns an API product into form values', () => {
    expect(productToForm(product)).toEqual({ name: 'Course', description: '', price: '199,90', active: true });
  });
});

describe('<ProductForm />', () => {
  it('shows validation errors and does not submit', async () => {
    const onSubmit = jest.fn();
    await render(<ProductForm submitLabel="Create product" onSubmit={onSubmit} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Create product' }));

    expect(await screen.findByText('Name is required')).toBeOnTheScreen();
    expect(screen.getByText('Price is required')).toBeOnTheScreen();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits the payload in cents', async () => {
    const onSubmit = jest.fn();
    await render(<ProductForm submitLabel="Create product" onSubmit={onSubmit} />);

    await fireEvent.changeText(screen.getByLabelText('Name'), 'Rust course');
    await fireEvent.changeText(screen.getByLabelText('Description'), 'Learn Axum');
    await fireEvent.changeText(screen.getByLabelText('Price (BRL)'), '199,90');
    await fireEvent.press(screen.getByRole('button', { name: 'Create product' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        name: 'Rust course',
        description: 'Learn Axum',
        price_cents: 19990,
        currency: 'BRL',
        active: true,
      }),
    );
  });

  it('previews the converted amount while typing', async () => {
    await render(<ProductForm submitLabel="Save" onSubmit={jest.fn()} />);
    await fireEvent.changeText(screen.getByLabelText('Price (BRL)'), '10,5');
    expect(screen.getByText(/1050 cents/)).toBeOnTheScreen();
  });
});
