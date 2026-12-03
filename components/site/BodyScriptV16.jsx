export default function BodyScriptV16({ p }) {
  return (
    <script type={"text/javascript"} dangerouslySetInnerHTML={{ __html: "jQuery(function() {jQuery.ajax({url: '/wp-admin/admin-ajax.php',type: \"POST\",data: {action: \"forminator_get_nonce\",form_id: \"1584\",},success: function (response) {jQuery('#forminator-module-1584 #forminator_nonce').val( response.data );}});})" }} />
  );
}
