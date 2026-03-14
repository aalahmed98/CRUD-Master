const { Op } = require("sequelize");
const Movie = require("../models/movie.model");

exports.create = async (req, res) => {
  const movie = await Movie.create(req.body);
  res.json(movie);
};

exports.findAll = async (req, res) => {
  const where = {};
  if (req.query.title) {
    where.title = { [Op.iLike]: `%${req.query.title}%` };
  }
  const movies = await Movie.findAll({ where });
  res.json(movies);
};

exports.findOne = async (req, res) => {
  const movie = await Movie.findByPk(req.params.id);
  if (!movie) return res.status(404).send("Movie not found");
  res.json(movie);
};

exports.update = async (req, res) => {
  const movie = await Movie.findByPk(req.params.id);
  if (!movie) return res.status(404).send("Movie not found");

  await movie.update(req.body);
  res.json(movie);
};

exports.delete = async (req, res) => {
  const movie = await Movie.findByPk(req.params.id);
  if (!movie) return res.status(404).send("Movie not found");

  await movie.destroy();
  res.send("Deleted");
};

exports.deleteAll = async (req, res) => {
  await Movie.destroy({ where: {} });
  res.send("All movies deleted");
};