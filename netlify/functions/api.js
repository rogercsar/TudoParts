const serverless = require('serverless-http');

let app;
let serverlessHandler;
let initError = null;

try {
  app = require('../../server');
  serverlessHandler = serverless(app);
} catch (err) {
  initError = err;
  console.error('[Netlify API] Falha na inicialização do servidor:', err);
}

exports.handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;

  if (initError || !serverlessHandler) {
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        ok: false,
        erro: 'Erro de inicialização do servidor de API.',
        detalhes: initError ? initError.message : 'Handler não disponível'
      })
    };
  }

  // Ajusta o path caso a chamada chegue via rota interna do Netlify Functions
  // Exemplo: /.netlify/functions/api/v1/produtos -> /api/v1/produtos
  if (event.path) {
    if (event.path.startsWith('/.netlify/functions/api')) {
      event.path = event.path.replace('/.netlify/functions/api', '/api');
    }
  }

  try {
    return await serverlessHandler(event, context);
  } catch (err) {
    console.error('[Netlify API] Erro ao processar requisição:', err);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        ok: false,
        erro: 'Erro interno ao processar requisição.',
        detalhes: err.message
      })
    };
  }
};
