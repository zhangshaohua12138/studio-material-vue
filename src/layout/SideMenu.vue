<script setup>
import {
  DataBoard,
  Setting,
  UserFilled,
  View,
  Postcard,
  List,
  Tickets,
  Medal,
} from '@element-plus/icons-vue'

/* 左侧菜单：桌面侧栏与移动端抽屉共用同一份。 */
defineProps({
  active: { type: String, required: true },
  collapsed: { type: Boolean, default: false },
})
const emit = defineEmits(['select'])
</script>

<template>
  <el-menu
    class="side-menu"
    :default-active="active"
    :collapse="collapsed"
    :collapse-transition="false"
    @select="(index) => emit('select', index)"
  >
    <el-menu-item index="dashboard">
      <el-icon><DataBoard /></el-icon>
      <template #title>工作台</template>
    </el-menu-item>
    <el-menu-item index="meeting">
      <el-icon><Setting /></el-icon>
      <template #title>会议设置</template>
    </el-menu-item>
    <el-menu-item index="roster">
      <el-icon><UserFilled /></el-icon>
      <template #title>名单管理</template>
    </el-menu-item>
    <el-sub-menu index="preview">
      <template #title>
        <el-icon><View /></el-icon>
        <span>物料预览</span>
      </template>
      <el-menu-item index="preview-cards">
        <el-icon><Postcard /></el-icon>
        <template #title>桌牌预览</template>
      </el-menu-item>
      <el-menu-item index="preview-sign">
        <el-icon><List /></el-icon>
        <template #title>签到表预览</template>
      </el-menu-item>
      <el-menu-item index="preview-badge">
        <el-icon><Tickets /></el-icon>
        <template #title>参会证预览</template>
      </el-menu-item>
      <el-menu-item index="preview-cert">
        <el-icon><Medal /></el-icon>
        <template #title>证书预览</template>
      </el-menu-item>
    </el-sub-menu>
  </el-menu>
</template>

<style scoped>
.side-menu {
  border-right: 0;
  background: transparent;
}
.side-menu:not(.el-menu--collapse) {
  width: 100%;
}
</style>
