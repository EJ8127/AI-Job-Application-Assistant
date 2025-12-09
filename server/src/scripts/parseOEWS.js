// Script to parse BLS OEWS XLSX file and understand its structure
const XLSX = require('xlsx');
const path = require('path');

const filePath = path.join(__dirname, '..', 'national_M2024_dl.xlsx');

console.log('Reading XLSX file:', filePath);

const workbook = XLSX.readFile(filePath);

console.log('\n=== WORKBOOK INFO ===');
console.log('Sheet names:', workbook.SheetNames);

// Read the first sheet
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];

console.log('\n=== SHEET:', sheetName, '===');

// Convert to JSON to see the data
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

console.log('\nTotal rows:', data.length);
console.log('\n=== FIRST 5 ROWS ===');
data.slice(0, 5).forEach((row, idx) => {
  console.log(`Row ${idx}:`, row);
});

// Try to find headers
console.log('\n=== COLUMN HEADERS (Row 0) ===');
const headers = data[0];
headers.forEach((header, idx) => {
  console.log(`Column ${idx}: "${header}"`);
});

// Show a sample data row
if (data.length > 1) {
  console.log('\n=== SAMPLE DATA ROW (Row 1) ===');
  const sampleRow = data[1];
  headers.forEach((header, idx) => {
    console.log(`${header}: ${sampleRow[idx]}`);
  });
}

// Search for Software Developers (SOC 15-1252)
console.log('\n=== SEARCHING FOR SOFTWARE DEVELOPERS (15-1252) ===');
const softwareDevRows = data.filter(row => {
  const socCode = String(row[0] || ''); // Assuming SOC code is first column
  return socCode.includes('15-1252') || socCode.includes('151252');
});

console.log(`Found ${softwareDevRows.length} rows for Software Developers`);
if (softwareDevRows.length > 0) {
  console.log('\nFirst match:');
  const firstMatch = softwareDevRows[0];
  headers.forEach((header, idx) => {
    console.log(`${header}: ${firstMatch[idx]}`);
  });
}
