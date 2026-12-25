# Martin Aleksandrov

[Online CV and portfolio](https://santush87.github.io/Martin-Aleksandrov_CV/)

Edit the content in `index.html`. The site runs directly from the repository root with no build step. Keep local asset URLs relative to the page. The two fonts are bundled with their SIL Open Font Licenses in `fonts/`.

## Preview

From the repository root, run `python3 _tools/preview.py`. Open [the local site](http://127.0.0.1:8751/Martin-Aleksandrov_CV/). Stop the server with Ctrl+C.

## Regenerate the CV

1. Open the local page in Chrome. Wait for the fonts and portrait to load.
2. Choose **Print** and **Save as PDF**. Select A4, portrait, default margins and 100% scale. Disable browser headers and footers. The print layout in `css/print.css` places the contacts under the role, expands the career entries and hides the implementation details and test example.
3. Save as `Martin-Aleksandrov-CV.pdf` in the repository root. Check the page breaks, select the text and open the contact and project links. Keep the document to one A4 page. Verify that Portfolio opens the public site even when printing locally.

## Check changes

- Load the local URL with each fragment in `#top`, `#about`, `#experience`, `#portfolio`, `#skill`, `#education` and `#contact`.
- Check both themes at 360, 390, 768 and 1440 pixels. Toggle the theme and reload.
- Check that Playtech starts open and both developer summaries remain visible. Use Tab, Enter and Space for the career entries and Implementation details. Escape closes the mobile menu. Use the arrow keys to select 2, 10 and 20 km. Expect 0, 1 and 2 stations, respectively.
- Verify that the PDF button downloads the new file and check the console and network panel for errors.

For an optional automated check, keep the preview running and use Node.js, Google Chrome and `playwright-core` in a second terminal. To run it without installing dependencies in this checkout, use a temporary directory on macOS.

```sh
tools_dir="$(mktemp -d "$TMPDIR/cv-check.XXXXXXXX")" &&
npm install --prefix "$tools_dir" --no-save --ignore-scripts playwright-core@1.64.1 &&
NODE_PATH="$tools_dir/node_modules" node _tools/check.cjs
```


To regenerate the PDF with the same Chrome print styles before running the checks, use the temporary tools directory from the previous command. This replaces the PDF in the repository root.

```sh
NODE_PATH="$tools_dir/node_modules" node _tools/check.cjs --export-pdf
```
