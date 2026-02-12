const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const sizes = {
  'mipmap-ldpi': 36,
  'mipmap-mdpi': 48,
  'mipmap-hdpi': 72,
  'mipmap-xhdpi': 96,
  'mipmap-xxhdpi': 144,
  'mipmap-xxxhdpi': 192
};

const sourcePath = 'public/1.png';
const baseDir = 'android/app/src/main/res';

async function generateIcons() {
  console.log(`📱 Generating Android app icons from: ${sourcePath}`);

  if (fs.existsSync(sourcePath)) {
    const stats = fs.statSync(sourcePath);
    console.log(`📊 Source image size: ${(stats.size / 1024).toFixed(2)} KB`);
  } else {
    console.error(`❌ Error: Source file not found at ${sourcePath}`);
    process.exit(1);
  }

  for (const [folder, size] of Object.entries(sizes)) {
    const targetDir = path.join(baseDir, folder);

    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    // Remove existing icons to force refresh
    const iconPath = path.join(targetDir, 'ic_launcher.png');
    const roundIconPath = path.join(targetDir, 'ic_launcher_round.png');
    if (fs.existsSync(iconPath)) fs.unlinkSync(iconPath);
    if (fs.existsSync(roundIconPath)) fs.unlinkSync(roundIconPath);

    // Generate ic_launcher.png (square icon)
    await sharp(sourcePath)
      .resize(size, size, {
        fit: 'cover'
      })
      .png()
      .toFile(path.join(targetDir, 'ic_launcher.png'));

    // Generate ic_launcher_round.png (round icon)
    await sharp(sourcePath)
      .resize(size, size, {
        fit: 'cover'
      })
      .png()
      .toFile(path.join(targetDir, 'ic_launcher_round.png'));

    console.log(`✅ Generated icons for ${folder} (${size}x${size})`);
  }

  console.log('✨ All icons generated successfully!');
}

generateIcons().catch(console.error);
