# All Resources Saver (Enhanced Edition)

**Version:** 2.0.4
**Author:** up209d (Enhanced by Antigravity)

A powerful Chrome/Brave extension to download **all** resources from a website (including 3D assets, fonts, and scripts) with a single click, maintaining the original folder structure. Optimized for creating perfect local clones for development.

## 🚀 Key Features

*   **📦 3D & Binary Asset Support:**
    *   Full support for **.glb, .gltf, .obj, .bin, .wasm, .fbx** files.
    *   **Smart Detection:** Automatically identifies 3D assets via MIME type and URL extensions.
    *   **Binary Safety:** Prevents corruption by strictly bypassing text formatters for binary files.
*   **🧠 Smart Wait & Auto-Scroll:**
    *   **Loading Screen Aware:** Waits for spinners and loading screens to disappear before capturing.
    *   **Lazy Loading Handler:** Automatically scrolls the page top-to-bottom to trigger lazy-loaded images and assets.
    *   **WebGL/Three.js Detection:** Extends wait time if `<canvas>` elements are detected to allow 3D scenes to fully render.
*   **💻 Localhost Optimized:**
    *   **URL Rewriting:** Converts absolute URLs to relative paths (`./assets/...`) so cloning works instantly on `localhost`.
    *   **Tracking Removal:** Automatically strips Google Analytics, Facebook Pixel, and Hotjar scripts from HTML.
    *   **Clean Paths:** Removes query strings (`?v=1.2`) while preserving meaningful directory structures (e.g., `wp-content/uploads`).
*   **✨ Professional Formatting:**
    *   Built-in **Prettier** formatting for HTML, CSS, JS, and JSON.
    *   Beauty-formats `.gltf` (JSON) files while keeping `.glb` (Binary) untouched.

## 🛠️ Installation (Developer Mode)

1.  **Build the project** (if not already built):
    ```bash
    npm install
    npm run build
    ```
2.  Open **Chrome** or **Brave** and go to `chrome://extensions` (or `brave://extensions`).
3.  Enable **Developer mode** (top right toggle).
4.  Click **Load unpacked**.
5.  Select the **`unpacked2x`** folder in this project directory.

## 📖 How to Use

1.  Open Developer Tools (**F12** or **Right Click > Inspect**).
2.  Navigate to the **"ResourcesSaver"** tab (you might need to click the `>>` icon if it's hidden).
3.  Click **"Save All Resources"**.
4.  The extension will:
    *   Scroll the page to load assets.
    *   Wait for loading screens to finish.
    *   Download a `.zip` file with all assets organized in their original folders.

## 🏗️ Development

-   **Build:** `npm run build` (Compiles to `unpacked2x/`)
-   **Watch:** `npm run dev` (Watches for changes and rebuilds)

## 📄 License
GPL-3.0+
