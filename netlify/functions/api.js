const serverless = require('serverless-http');
const app = require('../../server');

// Inicializa o manipulador serverless do Express
const serverlessHandler = serverless(app);

exports.handler = async (event, context) => {
  // Ajusta o path caso a chamada chegue via rota interna do Netlify Functions
  // Exemplo: /.netlify/functions/api/v1/produtos -> /api/v1/produtos
  if (event.path) {
    if (event.path.startsWith('/.netlify/functions/api')) {
      event.path = event.path.replace('/.netlify/functions/api', '/api');
    }
  }

  // Previne encerramento precoce antes do término do loop de eventos
  context.callbackWaitsForEmptyEventLoop = false;

  return await serverlessHandler(event, context);
};

