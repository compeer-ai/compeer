# @compeer-ai/ui

Solid UI components and their default Tailwind CSS utilities.

Import components from `@compeer-ai/ui`. In the application's Tailwind CSS entry point, import the default styles after Tailwind:

```css
@import "tailwindcss";
@import "@compeer-ai/ui/default.css";
```

The default stylesheet registers the UI package's source with Tailwind, so its component classes are detected even when the package is installed in `node_modules`. Applications can provide their own utilities instead of importing the defaults.
