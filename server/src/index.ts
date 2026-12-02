import app from './app.js';

if (!process.env.TZ) {
  process.env.TZ = 'Asia/Ho_Chi_Minh';
}

const port = Number(process.env.PORT ?? 3000);

app.listen(port, () => {
  console.log(`SERELLE API listening on http://localhost:${port}`);
});
