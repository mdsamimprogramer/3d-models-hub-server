const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const admin = require("firebase-admin");
require("dotenv").config();
const serviceAccount = require("./serviceKey.json");
const app = express();
const port = 3000;
app.use(cors());
app.use(express.json());

// user= model_db
// pass= k2cofe0Ii8Nrkn6J

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const uri = `mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@cluster0.qzimykk.mongodb.net/?appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

const verifyToken = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return res.status(401).send({ message: "Unauthorized: Token missing" });
  }
  const token = authorization.split(" ")[1];

  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).send({ message: "Forbidden: Invalid token" });
  }
};

async function run() {
  try {
    // await client.connect();

    const db = client.db("model_db");
    const modelCollection = db.collection("models");
    const downloadCollection = db.collection("downloads");

    // find
    app.get("/models", async (req, res) => {
      const result = await modelCollection.find().toArray();
      res.send(result);
    });

    app.get("/models/:id", verifyToken, async (req, res) => {
      const { id } = req.params;

      const objectId = new ObjectId(id);
      const result = await modelCollection.findOne({ _id: objectId });
      res.send({ success: true, result });
    });

    // post method
    // insertOne
    app.post("/models", async (req, res) => {
      const data = req.body;
      const result = await modelCollection.insertOne(data);
      res.send({
        success: true,
        result,
      });
    });

    // PUT
    // updateOne
    app.put("/models/:id", async (req, res) => {
      const { id } = req.params;
      const data = req.body;
      const objectId = new ObjectId(id);
      const filter = { _id: objectId };
      const update = {
        $set: data,
      };
      const result = await modelCollection.updateOne(filter, update);
      res.send({ success: true, result });
    });

    // delete
    app.delete("/models/:id", async (req, res) => {
      const { id } = req.params;
      const objectId = new ObjectId(id);
      const filer = { _id: objectId };
      const result = await modelCollection.deleteOne(filer);
      res.send({ success: true, result });
    });

    // latest 6 data /get/find
    app.get("/latest-models", async (req, res) => {
      const result = await modelCollection
        .find()
        .sort({ created_at: "asc" })
        .limit(6)
        .toArray();
      res.send(result);
    });

    app.get("/my-models", verifyToken, async (req, res) => {
      const email = req.query.email;
      const result = await modelCollection
        .find({ created_by: email })
        .toArray();
      res.send(result);
    });

    app.post("/downloads/:id", async (req, res) => {
      const data = req.body;
      const id = req.params.id;
      const result = await downloadCollection.insertOne(data);

      const filter = { _id: new ObjectId(id) };
      const update = {
        $inc: {
          downloads: 1,
        },
      };
      const downloadCounted = await modelCollection.updateOne(filter, update);

      res.send({ result, downloadCounted });
    });

    app.get("/my-downloads", verifyToken, async (req, res) => {
      const email = req.query.email;
      const result = await downloadCollection
        .find({ downloaded_by: email })
        .toArray();
      res.send(result);
    });

    // search card
    app.get("/search", async (req, res) => {
      const search_text = req.query.search;
      const result = await downloadCollection
        .find({ name: { $regex: search_text, $options: "i" } })
        .toArray();
      res.send(result);
    });

    // await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will clos
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Hello World! Md Samim Boss");
});

app.listen(port, () => {
  console.log(`Server is listening on port ${port}`);
});
