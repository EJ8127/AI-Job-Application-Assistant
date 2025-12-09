// Find Software Developers in OEWS data
const XLSX = require('xlsx');
const path = require('path');

const filePath = path.join(__dirname, '..', 'national_M2024_dl.xlsx');
const workbook = XLSX.readFile(filePath);
const worksheet = workbook.Sheets[workbook.SheetNames[0]];
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

const headers = data[0];

// Search for any occupation with "software" in the title
console.log('=== SEARCHING FOR "SOFTWARE" IN OCCUPATION TITLES ===\n');
const softwareJobs = data.filter((row, idx) => {
  if (idx === 0) return false; // Skip header
  const occTitle = String(row[9] || '').toLowerCase(); // OCC_TITLE is column 9
  return occTitle.includes('software');
});

console.log(`Found ${softwareJobs.length} software-related occupations\n`);

softwareJobs.forEach((row, idx) => {
  const occCode = row[8]; // OCC_CODE
  const occTitle = row[9]; // OCC_TITLE
  const totEmp = row[11]; // TOT_EMP
  const aMean = row[18]; // A_MEAN
  const aMedian = row[27]; // A_MEDIAN
  const aPct25 = row[26]; // A_PCT25
  const aPct75 = row[28]; // A_PCT75
  const aPct90 = row[29]; // A_PCT90

  console.log(`${idx + 1}. ${occCode} - ${occTitle}`);
  console.log(`   Employment: ${totEmp ? totEmp.toLocaleString() : 'N/A'}`);
  console.log(`   Annual Mean: $${aMean ? aMean.toLocaleString() : 'N/A'}`);
  console.log(`   Annual Median: $${aMedian ? aMedian.toLocaleString() : 'N/A'}`);
  console.log(`   25th: $${aPct25 ? aPct25.toLocaleString() : 'N/A'} | 75th: $${aPct75 ? aPct75.toLocaleString() : 'N/A'} | 90th: $${aPct90 ? aPct90.toLocaleString() : 'N/A'}`);
  console.log('');
});
