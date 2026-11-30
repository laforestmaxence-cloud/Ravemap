const {defineConfig}=require('@playwright/test');
module.exports=defineConfig({testDir:'./tests',testMatch:'ravemap-v480.spec.mjs',timeout:120000,expect:{timeout:15000},workers:2,use:{trace:'retain-on-failure'},projects:[{name:'Chromium audit',use:{browserName:'chromium'}},{name:'WebKit audit',use:{browserName:'webkit'}}]});
