// Script to understand the state OEWS file structure
const XLSX = require('xlsx');
const path = require('path');

const filePath = path.join(__dirname, '..', 'state_M2024_dl.xlsx');

console.log('Reading state XLSX file:', filePath);

const workbook = XLSX.readFile(filePath);

console.log('\n=== WORKBOOK INFO ===');
console.log('Sheet names:', workbook.SheetNames);

// Read the first sheet
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];

console.log('\n=== SHEET:', sheetName, '===');

// Convert to JSON
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

console.log('\nTotal rows:', data.length);
console.log('\n=== FIRST 3 ROWS ===');
data.slice(0, 3).forEach((row, idx) => {
  console.log(`Row ${idx}:`, row.slice(0, 15)); // First 15 columns
});

// Column headers
console.log('\n=== COLUMN HEADERS ===');
const headers = data[0];
headers.forEach((header, idx) => {
  console.log(`Column ${idx}: "${header}"`);
});

// Check unique states
const states = new Set();
const areas = new Set();
for (let i = 1; i < data.length; i++) {
  const areaCode = data[i][0]; // AREA
  const areaTitle = data[i][1]; // AREA_TITLE
  const primState = data[i][3]; // PRIM_STATE

  if (primState) states.add(primState);
  if (areaTitle) areas.add(areaTitle);
}

console.log('\n=== UNIQUE STATES ===');
console.log('Total unique PRIM_STATE values:', states.size);
console.log('States:', Array.from(states).sort());

console.log('\n=== SAMPLE AREAS ===');
console.log('Total unique areas:', areas.size);
console.log('First 20 areas:', Array.from(areas).slice(0, 20));

// Search for New York software developers
console.log('\n=== SEARCHING FOR NY SOFTWARE DEVELOPERS ===');
const nySoftwareDevRows = data.filter((row, idx) => {
  if (idx === 0) return false;
  const areaTitle = String(row[1] || '').toLowerCase();
  const occTitle = String(row[9] || '').toLowerCase();
  return areaTitle.includes('new york') && occTitle.includes('software');
});

console.log(`Found ${nySoftwareDevRows.length} rows`);
if (nySoftwareDevRows.length > 0) {
  console.log('\nFirst match:');
  const row = nySoftwareDevRows[0];
  headers.forEach((header, idx) => {
    if (idx < 32) console.log(`${header}: ${row[idx]}`);
  });
}
