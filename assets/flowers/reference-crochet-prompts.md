# Photo-inspired crochet collection

Generated with the built-in image_gen tool using four customer-supplied bouquet photos as subject and palette references. These are AI preview materials, not photographs of inventory or stitch-accurate reproductions. Prices remain samples. Wrapping textures are CSS illustrations.

## Prompt set

Use case: product-mockup. Asset type: ONE production sprite atlas for an interactive crochet bouquet builder.
Input images: the four attached images are STYLE AND SUBJECT REFERENCES ONLY. Generate new separate crochet flower stems inspired by their yarn texture, pastel palette, flower shapes; do not copy the full bouquets or the photos.
Create ONE clean atlas on a genuinely transparent alpha background, exactly 4 equal columns by 5 equal rows, 20 isolated individual upright stems, one per cell. Portrait image ideally 1600x2000 pixels. No gaps in grid geometry but each stem safely inside its own cell with 8% padding, never touch other cells. Every cell has same camera angle: front three-quarter view, soft neutral studio light, fine visible crocheted cotton yarn stitches, gently handmade irregularity. NOT realistic fresh flowers, NOT plastic, NOT illustrations.
Each flower head center at x=50%, y=22% of its cell; head diameter approximately 65% of cell width, narrow green yarn-wrapped stem runs vertically to x=50%, y=94%, small leaves near middle only. Same visual scale across cells. For spray flowers and leafy branches occupy upper half but keep single root centered at bottom. Clear crisp silhouettes with alpha transparency through spaces.
EXACT ordered grid, left to right:
Row 1: blush pink layered spiral crochet rose; powder blue layered crochet rose; butter yellow layered spiral crochet rose; ivory white ruffled crochet carnation.
Row 2: pastel pink closed crochet tulip; powder blue closed crochet tulip; pale butter yellow closed crochet tulip; creamy ivory closed crochet tulip.
Row 3: blush pink open five-petal crochet cosmos with pale yellow center; butter yellow open five-petal crochet flower with cream stamens; pale blue open ruffled five-petal crochet flower with white stamens; creamy ivory open five-petal crochet flower.
Row 4: a branching spray of 5 tiny blush pink crochet blossoms with darker pink centers; a branching spray of 7 tiny buttercream yellow blossoms; a low airy cluster of 7 small white five-petal crochet daisies with pale yellow centers; a spray of 5 small round yellow and ivory crocheted buds.
Row 5: leafy stem with 5 broad pointed sage green crochet leaves; tall narrow elongated dark sage crochet leaf stem; single white crochet daisy with golden yellow center; pale yellow crochet daisy with white center.
Transparent background, no table, no hands, no wrapping, no bouquets, no letters, no captions, no grid lines, no watermarks, no logos. This atlas will be sliced using exact CSS grid coordinates.

EDIT PASS
Use case: background-extraction. Edit the supplied crochet flower sprite atlas. Remove the entire gray checkerboard background and replace with GENUINE transparent alpha pixels in the PNG, not a picture of transparency. Preserve all 20 crochet flowers, colors, yarn detail and their 4-column 5-row ordering. Strict equal cells, each object fully inside its cell with small clear margins. No checkerboard, no white backdrop, no shadow outside objects. Output actual RGBA transparent PNG for compositing individual stems in a web bouquet builder.
