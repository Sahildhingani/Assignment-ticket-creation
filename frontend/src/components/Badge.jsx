import { labelize } from '../utils/format';

export default function Badge({ value, type = 'status' }) {
  const cls = type === 'priority' ? `badge badge-${value}` : `badge badge-${value}`;
  return <span className={cls}>{labelize(value)}</span>;
}
