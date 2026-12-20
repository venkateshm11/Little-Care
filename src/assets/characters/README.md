# Authorized Character Assets Directory

**Copyright notice:** Do NOT place unauthorized screenshots or generic bear/panda illustrations here and present them as original Bubu & Dudu characters.

When you have properly licensed / authorized transparent PNG or WebP artwork for Bubu (white character) and Dudu (brown character), place the files inside `public/characters/` using these exact filenames:

| Asset Key | Expected Path | Recommended Size | Used In |
| --- | --- | --- | --- |
| `bubu-idle` | `public/characters/bubu-idle.webp` | 256×256 transparent | Bubu Home header, Auth |
| `bubu-eating` | `public/characters/bubu-eating.webp` | 256×256 transparent | Food button, Food celebration |
| `bubu-drinking` | `public/characters/bubu-drinking.webp` | 256×256 transparent | Water button, Water celebration |
| `bubu-happy` | `public/characters/bubu-happy.webp` | 256×256 transparent | Completed goals, celebrations |
| `bubu-sleepy` | `public/characters/bubu-sleepy.webp` | 256×256 transparent | Goodnight state |
| `dudu-idle` | `public/characters/dudu-idle.webp` | 256×256 transparent | Dudu Dashboard header, Auth |
| `dudu-cheering` | `public/characters/dudu-cheering.webp` | 256×256 transparent | Food/Water celebration popup |
| `dudu-love` | `public/characters/dudu-love.webp` | 256×256 transparent | Messages panel |
| `dudu-sleepy` | `public/characters/dudu-sleepy.webp` | 256×256 transparent | Goodnight state |
| `couple-goodnight` | `public/characters/couple-goodnight.webp` | 360×240 transparent | Evening goodnight card |

After adding the files, update `src/constants/characterAssets.js`:

```js
export const AUTHORIZED_ASSETS_ENABLED = true;
```

Remember: **Bubu = white character (girlfriend)** and **Dudu = brown character (boyfriend)**. Never swap their roles or colors.
