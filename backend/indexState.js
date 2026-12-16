
let indexReady = false;

function setIndexReady(status) {
  indexReady = status;
}

function isIndexReady() {
  return indexReady;
}

module.exports = {
  setIndexReady,
  isIndexReady
};
