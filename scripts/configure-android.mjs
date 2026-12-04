import fs from 'fs';
import path from 'path';

const root = process.cwd();
const androidDir = path.join(root, 'android');

if (!fs.existsSync(androidDir)) {
  console.error('[AETHER] android/ folder not found. Run `npx cap add android` first.');
  process.exit(1);
}

const varsPath = path.join(androidDir, 'variables.gradle');
if (fs.existsSync(varsPath)) {
  let vars = fs.readFileSync(varsPath, 'utf8');
  vars = vars.replace(/minSdkVersion\s*=\s*\d+/, 'minSdkVersion = 26');
  vars = vars.replace(/compileSdkVersion\s*=\s*\d+/, 'compileSdkVersion = 36');
  vars = vars.replace(/targetSdkVersion\s*=\s*\d+/, 'targetSdkVersion = 35');
  fs.writeFileSync(varsPath, vars, 'utf8');
  console.log('[AETHER] Updated variables.gradle (minSdk 26, compileSdk 36, targetSdk 35).');
}

const rootGradlePath = path.join(androidDir, 'build.gradle');
let rootGradle = fs.readFileSync(rootGradlePath, 'utf8');
rootGradle = rootGradle.replace(
  /com\.android\.tools\.build:gradle:[0-9.]+/,
  'com.android.tools.build:gradle:8.9.1'
);
if (!rootGradle.includes('kotlin-gradle-plugin')) {
  rootGradle = rootGradle.replace(
    /dependencies\s*\{/,
    `dependencies {
        classpath "org.jetbrains.kotlin:kotlin-gradle-plugin:2.1.0"`
  );
}
fs.writeFileSync(rootGradlePath, rootGradle, 'utf8');

const appGradlePath = path.join(androidDir, 'app', 'build.gradle');
let appGradle = fs.readFileSync(appGradlePath, 'utf8');
if (!appGradle.includes('kotlin-android')) {
  appGradle = appGradle.replace(
    /apply plugin:\s*'com\.android\.application'/,
    `apply plugin: 'com.android.application'
apply plugin: 'kotlin-android'`
  );
}
if (!appGradle.includes('kotlinOptions')) {
  appGradle = appGradle.replace(
    /android\s*\{/,
    `android {
    kotlinOptions {
        jvmTarget = '21'
    }`
  );
}
if (!appGradle.includes('androidx.health.connect:connect-client')) {
  appGradle = appGradle.replace(
    /dependencies\s*\{/,
    `dependencies {
    implementation "androidx.health.connect:connect-client:1.1.0"
    implementation "org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0"`
  );
}
fs.writeFileSync(appGradlePath, appGradle, 'utf8');

// Copy HealthConnectPlugin.kt
const pluginDir = path.join(androidDir, 'app', 'src', 'main', 'java', 'com', 'aetheros', 'biometrics', 'plugins');
fs.mkdirSync(pluginDir, { recursive: true });
fs.copyFileSync(
  path.join(root, 'android-native', 'HealthConnectPlugin.kt'),
  path.join(pluginDir, 'HealthConnectPlugin.kt')
);

// MainActivity.java: register plugin + dark edge-to-edge bars + native back-gesture bridge to React page stack
const mainActivityPath = path.join(androidDir, 'app', 'src', 'main', 'java', 'com', 'aetheros', 'biometrics', 'MainActivity.java');
const mainActivityContent = `package com.aetheros.biometrics;

import android.graphics.Color;
import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.aetheros.biometrics.plugins.HealthConnectPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(HealthConnectPlugin.class);
        super.onCreate(savedInstanceState);
        getWindow().getDecorView().setBackgroundColor(Color.parseColor("#07090D"));
        WindowInsetsControllerCompat controller =
            new WindowInsetsControllerCompat(getWindow(), getWindow().getDecorView());
        controller.setAppearanceLightStatusBars(false);
        controller.setAppearanceLightNavigationBars(false);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (bridge != null && bridge.getWebView() != null) {
                    bridge.getWebView().evaluateJavascript(
                        "(function(){ return window.__aetherHandleBack ? window.__aetherHandleBack() : false; })()",
                        value -> {
                            if (!"true".equals(value)) {
                                runOnUiThread(() -> finish());
                            }
                        }
                    );
                } else {
                    finish();
                }
            }
        });
    }
}
`;
fs.writeFileSync(mainActivityPath, mainActivityContent, 'utf8');

// Update AndroidManifest.xml
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');

const permissionsBlock = `
    <uses-permission android:name="android.permission.health.READ_STEPS" />
    <uses-permission android:name="android.permission.health.READ_HEART_RATE" />
    <uses-permission android:name="android.permission.health.READ_RESTING_HEART_RATE" />
    <uses-permission android:name="android.permission.health.READ_HEART_RATE_VARIABILITY" />
    <uses-permission android:name="android.permission.health.READ_SLEEP" />
    <uses-permission android:name="android.permission.health.READ_EXERCISE" />
    <uses-permission android:name="android.permission.health.READ_OXYGEN_SATURATION" />
    <uses-permission android:name="android.permission.health.READ_ACTIVE_CALORIES_BURNED" />
    <uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
    <uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
    <queries>
        <package android:name="com.google.android.apps.healthdata" />
    </queries>
`;

if (!manifest.includes('READ_RESTING_HEART_RATE')) {
  manifest = manifest.replace('</manifest>', `${permissionsBlock}
</manifest>`);
}

const rationaleBlock = `
        <activity-alias
            android:name="ViewPermissionUsageActivity"
            android:exported="true"
            android:targetActivity=".MainActivity"
            android:permission="android.permission.START_VIEW_PERMISSION_USAGE">
            <intent-filter>
                <action android:name="android.intent.action.VIEW_PERMISSION_USAGE" />
                <category android:name="android.intent.category.HEALTH_PERMISSIONS" />
            </intent-filter>
        </activity-alias>
`;

if (!manifest.includes('VIEW_PERMISSION_USAGE')) {
  manifest = manifest.replace(
    '</activity>',
    `            <intent-filter>
                <action android:name="androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE" />
            </intent-filter>
        </activity>
${rationaleBlock}`
  );
}
fs.writeFileSync(manifestPath, manifest, 'utf8');

// Logo #4 Android Adaptive Icon (vector foreground on #07090D background, no circles/squares behind mark)
const resDir = path.join(androidDir, 'app', 'src', 'main', 'res');
const valuesDir = path.join(resDir, 'values');
const drawableDir = path.join(resDir, 'drawable');
const anydpiDir = path.join(resDir, 'mipmap-anydpi-v26');
fs.mkdirSync(valuesDir, { recursive: true });
fs.mkdirSync(drawableDir, { recursive: true });
fs.mkdirSync(anydpiDir, { recursive: true });

fs.writeFileSync(
  path.join(valuesDir, 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#07090D</color>
</resources>
`,
  'utf8'
);

fs.writeFileSync(
  path.join(drawableDir, 'ic_launcher_foreground.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <group
        android:translateX="19"
        android:translateY="31"
        android:scaleX="0.58"
        android:scaleY="0.58">
        <path
            android:pathData="M6,54 C20,49 30,37 38,26 L44,37 L56,10 L65,29 L73,48 C75,51 79,50 81,45 L84,39 L88,47 L93,21 L98,64 L103,45 C105,42 110,43 115,44"
            android:strokeColor="#00D084"
            android:strokeWidth="5.4"
            android:strokeLineCap="round"
            android:strokeLineJoin="round" />
        <path
            android:pathData="M22,49 C34,45 43,40 50,28"
            android:strokeColor="#34D399"
            android:strokeAlpha="0.72"
            android:strokeWidth="2.8"
            android:strokeLineCap="round" />
    </group>
</vector>
`,
  'utf8'
);

const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`;
fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), adaptiveXml, 'utf8');
fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), adaptiveXml, 'utf8');

// Fallback PNGs for legacy launchers
const icon512 = path.join(root, 'public', 'icons', 'aether-maskable.png');
const icon192 = path.join(root, 'public', 'icons', 'aether-192.png');
for (const folder of ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi', 'mipmap-xxhdpi', 'mipmap-xxxhdpi']) {
  const targetDir = path.join(resDir, folder);
  if (fs.existsSync(targetDir)) {
    const src = folder === 'mipmap-mdpi' || folder === 'mipmap-hdpi' ? icon192 : icon512;
    fs.copyFileSync(src, path.join(targetDir, 'ic_launcher.png'));
    fs.copyFileSync(src, path.join(targetDir, 'ic_launcher_round.png'));
  }
}

console.log('[AETHER] Android v3.1 configured (SDK 36, Health Connect 1.1.0, Native Back Gesture, Logo #4 Adaptive Icon).');
