const express = require("express");
const https = require("https");

const app = express();
app.use(express.json());

// شبیه‌سازی نتایج سرچ برای تست
const mockResults = {
  javascript: [
    "https://developer.mozilla.org/en-US/docs/Web/JavaScript",
    "https://www.javascript.com/",
    "https://github.com/topics/javascript",
    "https://nodejs.org/en/",
    "https://github.com/microsoft/TypeScript",
    "https://reactjs.org/",
    "https://vuejs.org/",
    "https://angular.io/",
    "https://jquery.com/",
    "https://lodash.com/",
  ],
  hami: [
    "https://example.com/hami",
    "https://github.com/hami-projects",
    "https://stackoverflow.com/users/hami",
    "https://github.com/hami",
    "https://linkedin.com/in/hami",
    "https://twitter.com/hami",
    "https://medium.com/@hami",
  ],
  react: [
    "https://reactjs.org/",
    "https://github.com/facebook/react",
    "https://create-react-app.dev/",
    "https://nextjs.org/",
    "https://github.com/vercel/next.js",
  ],
};

// جستجوی واقعی با Yahoo (کار می‌کنه)
function searchYahoo(keyword, website) {
  return new Promise((resolve, reject) => {
    const searchUrl = `https://search.yahoo.com/search?p=${encodeURIComponent(
      keyword
    )}&n=50`;

    const options = {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
        "Accept-Encoding": "gzip, deflate, br",
        Connection: "keep-alive",
        "Upgrade-Insecure-Requests": "1",
      },
    };

    console.log("Searching Yahoo for:", keyword);

    https
      .get(searchUrl, options, (res) => {
        let data = "";

        res.on("data", (chunk) => {
          data += chunk;
        });

        res.on("end", () => {
          console.log("Yahoo Response length:", data.length);

          const links = [];

          // Yahoo link extraction patterns
          const patterns = [
            /<a[^>]*href="(https?:\/\/[^"]+)"/g,
            /RU=([^\/]+)/g, // Yahoo's redirect format
          ];

          patterns.forEach((pattern) => {
            let match;
            while ((match = pattern.exec(data)) !== null) {
              let url = match[1];

              try {
                url = decodeURIComponent(url);
              } catch (e) {}

              if (
                url &&
                url.startsWith("http") &&
                !url.includes("yahoo.com") &&
                !url.includes("ads") &&
                !url.includes("sponsored") &&
                !url.includes("googleads")
              ) {
                url = url.split("?")[0].split("#")[0];

                if (!links.includes(url)) {
                  links.push(url);
                  console.log(`Yahoo found:`, url);
                }
              }
            }
          });

          console.log(`Yahoo total found ${links.length} links`);

          // Find target site
          const targetDomain = website.replace(/^https?:\/\//, "").replace(/^www\./, "");

          for (let i = 0; i < links.length; i++) {
            const linkDomain = links[i]
              .replace(/^https?:\/\//, "")
              .replace(/^www\./, "")
              .split("/")[0];

            if (linkDomain.includes(targetDomain) || links[i].includes(website)) {
              resolve({
                position: i + 1,
                url: links[i],
                found: true,
                totalLinks: links.length,
                engine: "Yahoo",
              });
              return;
            }
          }

          resolve({
            position: -1,
            found: false,
            message: "سایت در یاهو پیدا نشد",
            totalLinks: links.length,
            searchedFor: website,
            engine: "Yahoo",
          });
        });
      })
      .on("error", (err) => {
        reject(err);
      });
  });
}

// Mock search function for demo
function mockSearch(keyword, website) {
  const results = mockResults[keyword.toLowerCase()] || [];

  console.log(`Mock search for: ${keyword}`);
  console.log(`Available results:`, results);

  const targetDomain = website.replace(/^https?:\/\//, "").replace(/^www\./, "");

  for (let i = 0; i < results.length; i++) {
    const linkDomain = results[i]
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0];

    if (linkDomain.includes(targetDomain) || results[i].includes(website)) {
      return {
        position: i + 1,
        url: results[i],
        found: true,
        totalLinks: results.length,
        engine: "Mock (for demo)",
        note: "این یک نتیجه تست است - برای نتایج واقعی از engine=yahoo استفاده کنید",
      };
    }
  }

  return {
    position: -1,
    found: false,
    message: "سایت در نتایج تست پیدا نشد",
    totalLinks: results.length,
    searchedFor: website,
    engine: "Mock (for demo)",
    availableKeywords: Object.keys(mockResults),
    note: "این یک نتیجه تست است - کلمات موجود: " + Object.keys(mockResults).join(", "),
  };
}

// API endpoints
app.get("/search", async (req, res) => {
  try {
    const { keyword, website, engine = "mock" } = req.query;

    if (!keyword || !website) {
      return res.json({
        error: "کلمه کلیدی و وبسایت لازمه",
        example: "/search?keyword=javascript&website=github.com&engine=mock",
      });
    }

    let result;
    if (engine === "yahoo") {
      result = await searchYahoo(keyword, website);
    } else {
      result = mockSearch(keyword, website);
    }

    res.json(result);
  } catch (error) {
    res.json({ error: "خطا در جستجو: " + error.message });
  }
});

app.post("/search", async (req, res) => {
  try {
    const { keyword, website, engine = "mock" } = req.body;

    if (!keyword || !website) {
      return res.json({ error: "کلمه کلیدی و وبسایت لازمه" });
    }

    let result;
    if (engine === "yahoo") {
      result = await searchYahoo(keyword, website);
    } else {
      result = mockSearch(keyword, website);
    }

    res.json(result);
  } catch (error) {
    res.json({ error: "خطا در جستجو: " + error.message });
  }
});

// Test endpoint
app.get("/test", (req, res) => {
  res.json({
    message: "سرور کار می‌کنه!",
    availableTests: [
      "/search?keyword=javascript&website=github.com (Mock test)",
      "/search?keyword=hami&website=github.com (Mock test)",
      "/search?keyword=javascript&website=github.com&engine=yahoo (Real Yahoo search)",
    ],
    mockKeywords: Object.keys(mockResults),
  });
});

app.listen(3000, () => {
  console.log("🚀 Server started on port 3000");
  console.log("");
  console.log("📝 تست با نتایج شبیه‌سازی شده:");
  console.log("   /search?keyword=javascript&website=github.com");
  console.log("   /search?keyword=hami&website=github.com");
  console.log("");
  console.log("🔍 تست با یاهو (واقعی):");
  console.log("   /search?keyword=javascript&website=github.com&engine=yahoo");
  console.log("");
  console.log("✅ بررسی سرور:");
  console.log("   /test");
});
