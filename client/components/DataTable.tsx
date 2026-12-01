export function DataTable({ columns, rows, label }: { columns: string[]; rows: unknown[][]; label: string }) {
  return (<div className="table-wrap" dir="ltr" tabIndex={0} role="region" aria-label={label}><table>
    <thead><tr>{columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}><bdi>{v === null ? 'NULL' : String(v)}</bdi></td>)}</tr>)}</tbody>
  </table></div>);
}
