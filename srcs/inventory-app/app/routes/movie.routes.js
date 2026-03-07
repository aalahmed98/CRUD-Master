const express = require("express");
const router = express.Router();
const movies = require("../controllers/movie.controller");

router.post("/movies", movies.create);
router.get("/movies", movies.findAll);
router.get("/movies/:id", movies.findOne);
router.put("/movies/:id", movies.update);
router.delete("/movies/:id", movies.delete);
router.delete("/movies", movies.deleteAll);

module.exports = router;