async function main() {
  const response = await globalThis.fetch('http://localhost:5000/admin/api/reports');
  console.log('status', response.status);
  const text = await response.text();
  console.log(text.slice(0, 1000));
}

main().catch((err) => {
  console.error('Request failed:', err);
});