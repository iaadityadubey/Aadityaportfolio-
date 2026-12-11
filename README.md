# Aaditya Dubey — Portfolio

Static site (HTML/CSS/JS, no build step). Deploy on Vercel as-is: framework preset **Other**, no build command, output directory `.` (root). `vercel.json` turns on clean URLs (`/work/pawfront` → `work/pawfront.html`).

Pages: Home (scroll portrait), Projects, Contact, and five case studies, each with a full read and a quick read.

Case studies are coded from the Figma frames ("Aaditya Portfolio" file, "new case study" page): all copy is real text, styled by `assets/cs.css`. Images live in `assets/media` as high-resolution WebP (icons as SVG). `assets/cs.js` runs the hero and step carousels, the sticky side menu with scroll-spy, and instant Full/Quick read switching. The 1440px layout scales down on smaller screens.
