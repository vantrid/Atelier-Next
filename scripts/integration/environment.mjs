export default function environment(){
 const allowed=/^(path|pathext|windir|systemroot|systemdrive|temp|tmp|userprofile|appdata|localappdata|comspec|username|programfiles.*|homedrive|homepath|os|processor_architecture|number_of_processors)$/i;
 return {...Object.fromEntries(Object.entries(process.env).filter(([key])=>allowed.test(key))),
  NEXT_TELEMETRY_DISABLED:'1',ATELIER_AI_EGRESS:'disabled',ATELIER_DOMAIN_DNS:'disabled',
  MARKETING_PUBLISH_ENABLED:'false',META_PAGE_PUBLISH_ENABLED:'false',MARKETING_DIRECT_ENABLED:'false',
  MESSENGER_MARKETING_ENABLED:'false',ZALO_MARKETING_ENABLED:'false',npm_config_offline:'true'};
}
