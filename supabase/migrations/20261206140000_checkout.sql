-- Checkout support: stock consumption on payment, lookup indexes.

alter table public.orders add column stock_consumed_at timestamptz;
alter table public.orders add column payment_due_date date;

create index orders_payment_intent_idx on public.orders (stripe_payment_intent_id);

-- Decrease stock for the items of a paid order. Idempotent: runs once per order.
create or replace function public.consume_order_stock(p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  marked uuid;
begin
  update public.orders set stock_consumed_at = now()
  where id = p_order_id and stock_consumed_at is null
  returning id into marked;
  if marked is null then
    return false;
  end if;

  update public.products p
  set stock_qty = greatest(0, p.stock_qty - i.qty)
  from (
    select product_id, sum(qty)::int as qty
    from public.order_items
    where order_id = p_order_id and product_id is not null
    group by product_id
  ) i
  where p.id = i.product_id;
  return true;
end;
$$;

revoke all on function public.consume_order_stock(uuid) from public;
grant execute on function public.consume_order_stock(uuid) to service_role;
