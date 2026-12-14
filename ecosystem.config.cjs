module.exports = {
  apps: [
    {
      name: "undercover-stealth",
      script: "server/src/index.js",
      cwd: __dirname,
      // PENTING: Wajib 1 instance karena room & state Socket.IO disimpan di memori Node.js.
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      env_production: {
        NODE_ENV: "production",
        PORT: 4000,
        HOST: "0.0.0.0",
      },
    },
  ],
};
