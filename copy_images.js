const fs = require('fs');
const path = require('path');

const srcDir = 'C:\\Users\\Muetaz layyas\\.gemini\\antigravity\\brain\\fef1ad36-5f8b-44f0-ae16-bd80166d66a7';
const destDir = 'c:\\Users\\Muetaz layyas\\Desktop\\news\\public\\assets\\images';

// Ensure destination exists
fs.mkdirSync(destDir, { recursive: true });
console.log('Created destination directory:', destDir);

const files = fs.readdirSync(srcDir);

const mappings = {
  'hero_ai': 'hero_ai.png',
  'latest_environment': 'latest_environment.png',
  'latest_economy': 'latest_economy.png',
  'latest_technology': 'latest_technology.png',
  'latest_culture': 'latest_culture.png',
  'featured_travel': 'featured_travel.png',
  'selected_sports': 'selected_sports.png',
  'selected_culture': 'selected_culture.png',
  'selected_health': 'selected_health.png',
  'selected_science': 'selected_science.png',
};

// Copy primary generated images
for (const file of files) {
  for (const [prefix, destName] of Object.entries(mappings)) {
    if (file.startsWith(prefix) && file.endsWith('.png')) {
      const srcPath = path.join(srcDir, file);
      const destPath = path.join(destDir, destName);
      fs.copyFileSync(srcPath, destPath);
      console.log(`Copied ${file} -> ${destName}`);
    }
  }
}

// Copy fallback/duplicate images for "Most Read" sidebar to match categories
const mostReadMappings = {
  'selected_health': 'most_read_1.png',  // health
  'selected_science': 'most_read_2.png', // science
  'featured_travel': 'most_read_3.png',  // lifestyle
  'selected_culture': 'most_read_4.png',  // culture
  'hero_ai': 'most_read_5.png',          // tech
};

for (const [srcPrefix, destName] of Object.entries(mostReadMappings)) {
  const matchingFile = files.find(f => f.startsWith(srcPrefix) && f.endsWith('.png'));
  if (matchingFile) {
    const srcPath = path.join(srcDir, matchingFile);
    const destPath = path.join(destDir, destName);
    fs.copyFileSync(srcPath, destPath);
    console.log(`Copied Most Read: ${matchingFile} -> ${destName}`);
  }
}

console.log('All image assets copied successfully.');
