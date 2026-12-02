# Refraction

A scroll transition between two abstract seascapes. The first title lifts and softens as the sky changes colour. The second title rises into place. Scroll back to reverse the motion.

[Open the live demo](https://leandrerutz.github.io/scroll-transition/)

## Run locally

Serve this folder with any static server. With Python installed, run `python3 -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000`.

## How it works

- `scroll.js` maps native scroll position to keyframes for movement, opacity and blur. It draws only while the scene is moving.
- `style.css` draws both seascapes with gradients and pins the stage during the transition.
- `index.html` holds the two sections. They follow normal document flow with reduced motion, on short viewports or with JavaScript disabled.

The demo runs entirely in the browser. It has no packages, build step, analytics or remote assets.
