# FreshFirst Food Saver

go through the uploaded zip file, it is the web application described below:

The above uploaded zip file is a web application which takes the expiry date of any food item from the user via adding manually using add item option. And one of the features is remaining that is... Adding the food's expiry date by clicking the photo of the packet, including the expiry date, by integrating NLP and LLM the expiry date which ay be any format has to be converted into standard time(dd-mm-yyyy) so, basically in machine understandable format and by identifying the expiry date, this web app will notify the end user prior five to three days the food expires. It notifies the user saying that this particular food is expiring, so use this first. Do not waste food. And then there is a feature called recipe suggestion, which is helpful for the current generation as current generation is not that- ... well in cooking. So it will give the suggestions for the recipes based on the food item which is expiring first. And then there is a guilt tracker. So if suppose the user wastes the food, then along with the price, the food has to go to the Guilt tracker there, the total amount wasted and also the total food wasted by the user has to be calculated. So all this has already done, but has to be improvised .
Make a separate dashboard for every feature, also upgrade the dashboard into more attractive and official format.

"FIRST GO THROUGH THE UPLOADED ZIP FILE THEN MAKE CHANGES ACCORDINGLY AS MENTIONED ABOVE"

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ea950a16-7d2c-469c-932b-eb8bbd59015b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

### Recipe video playback

Recipe videos are searched through the YouTube Data API and open directly in YouTube. To enable video lookup locally:

1. In [Google Cloud Console](https://console.cloud.google.com/apis/library/youtube.googleapis.com), enable **YouTube Data API v3** and create an API key under **APIs & Services → Credentials**.
2. Restrict the key to the YouTube Data API v3.
3. Add `YOUTUBE_API_KEY=your-key` to the project `.env` file. Do not prefix it with `VITE_`; the key is used only on the server.
4. Restart `npm run dev`.

For production, configure `YOUTUBE_API_KEY` as a server-side secret in your hosting provider's environment settings, then redeploy. Never expose it in client-side code.

The app prioritizes embeddable videos. The VS Code preview may not support YouTube's video codec. For playback, open the app in a regular Chrome or Edge browser, then click **Watch now**.
