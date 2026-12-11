export default function BodyScriptV27({ p }) {
  return (
    <script type={"text/javascript"} dangerouslySetInnerHTML={{ __html: "jQuery(function() {jQuery.ajax({url: '/wp-admin/admin-ajax.php',type: \"POST\",data: {action: \"forminator_get_nonce\",form_id: \"2425\",},success: function (response) {jQuery('#forminator-module-2425 #forminator_nonce').val( response.data );}});})" }} />
  );
}
